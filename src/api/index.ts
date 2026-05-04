import { Hono } from 'hono';
import { cors } from "hono/cors"

const app = new Hono().basePath('api');
app.use(cors({ origin: "*" }));

app.get('/ping', (c) => c.json({ message: `Pong! ${Date.now()}` }));

// ── In-memory cache (5 min TTL) ───────────────────────────────
const cache = new Map<string, { data: unknown; expires: number }>();
function getCache(key: string) {
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.data;
  cache.delete(key);
  return null;
}
function setCache(key: string, data: unknown, ttlMs = 5 * 60 * 1000) {
  cache.set(key, { data, expires: Date.now() + ttlMs });
}

// ── GitHub API proxy ──────────────────────────────────────────
// Routes all GitHub calls through server with optional token + caching
app.get('/gh/*', async (c) => {
  const path = c.req.path.replace(/^\/api\/gh/, '');
  const search = new URL(c.req.url).search;
  const cacheKey = path + search;

  const cached = getCache(cacheKey);
  if (cached) return c.json(cached);

  const url = `https://api.github.com${path}${search}`;
  const headers: Record<string, string> = {
    'Accept': path.includes('/search/') ? 'application/vnd.github.cloak-preview+json' : 'application/vnd.github.v3+json',
    'User-Agent': 'BuildLog-App',
  };
  const token = (c.env as any)?.GITHUB_TOKEN;
  if (token) headers['Authorization'] = `Bearer ${token}`;

  try {
    const res = await fetch(url, { headers });
    const data = await res.json();

    if (res.ok) {
      setCache(cacheKey, data);
      return c.json(data);
    }

    // Don't cache errors
    return c.json(data, res.status as any);
  } catch (err: any) {
    return c.json({ error: err.message }, 502);
  }
});

// ── X profile scraper ─────────────────────────────────────────
app.get('/xprofile/:handle', async (c) => {
  const handle = c.req.param('handle').replace('@', '');
  if (!handle) return c.json({ error: 'no handle' }, 400);

  const cached = getCache(`xprofile:${handle}`);
  if (cached) return c.json(cached);

  try {
    const res = await fetch(`https://x.com/${handle}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      }
    });
    if (!res.ok) return c.json({ error: `x.com returned ${res.status}` }, 502);
    const html = await res.text();
    const followersMatch = html.match(/"normal_followers_count":(\d+)/) || html.match(/"followers_count":(\d+)/);
    const statusesMatch = html.match(/"statuses_count":(\d+)/);
    const nameMatch = html.match(/"name":"([^"]+)"/);
    const descriptionMatch = html.match(/"description":"([^"]+)"/);
    const result = {
      handle,
      followers: followersMatch ? parseInt(followersMatch[1]) : null,
      statusesCount: statusesMatch ? parseInt(statusesMatch[1]) : null,
      name: nameMatch ? nameMatch[1] : null,
      bio: descriptionMatch ? descriptionMatch[1] : null,
    };
    setCache(`xprofile:${handle}`, result, 10 * 60 * 1000); // 10 min TTL
    return c.json(result);
  } catch (err: any) {
    return c.json({ error: err.message }, 502);
  }
});

// ── X recent tweets (via Twitter syndication, no auth) ────────
app.get('/xtweets/:handle', async (c) => {
  const handle = c.req.param('handle').replace('@', '');
  if (!handle) return c.json({ error: 'no handle' }, 400);

  const cacheKey = `xtweets:${handle}`;
  const cached = getCache(cacheKey);
  if (cached) return c.json(cached);

  try {
    const url = `https://syndication.twitter.com/srv/timeline-profile/screen-name/${handle}?count=10&lang=en`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml,*/*',
      }
    });
    if (!res.ok) return c.json({ error: `syndication returned ${res.status}`, tweets: [] });

    const html = await res.text();
    const match = html.match(/<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/s);
    if (!match) return c.json({ error: 'no data in page', tweets: [] });

    const data = JSON.parse(match[1]);
    const entries: any[] = data?.props?.pageProps?.timeline?.entries ?? [];

    const tweets = entries
      .filter((e: any) => e.type === 'tweet')
      .slice(0, 4)
      .map((e: any) => {
        const t = e.content?.tweet ?? {};
        const media: any[] = t.entities?.media ?? [];
        // Strip t.co links from text
        let text: string = t.full_text || t.text || '';
        text = text.replace(/https:\/\/t\.co\/\S+/g, '').trim();
        return {
          id: t.conversation_id_str || '',
          text,
          date: t.created_at || '',
          likes: t.favorite_count ?? 0,
          retweets: t.retweet_count ?? 0,
          replies: t.reply_count ?? 0,
          mediaUrl: media[0]?.media_url_https ?? null,
          url: `https://x.com/${handle}/status/${t.conversation_id_str}`,
        };
      });

    const result = { handle, tweets };
    setCache(cacheKey, result, 10 * 60 * 1000); // 10 min cache
    return c.json(result);
  } catch (err: any) {
    return c.json({ error: err.message, tweets: [] }, 500);
  }
});


app.post('/upload-image', async (c) => {
  try {
    const body = await c.req.json() as { base64: string };
    if (!body.base64) return c.json({ error: 'no base64' }, 400);
    const b64 = body.base64.replace(/^data:image\/\w+;base64,/, '');
    const form = new FormData();
    form.append('image', b64);
    form.append('type', 'base64');
    const res = await fetch('https://api.imgur.com/3/image', {
      method: 'POST',
      headers: { 'Authorization': 'Client-ID 546c25a59c58ad7' },
      body: form,
    });
    const data = await res.json() as { success: boolean; data: { link: string } };
    if (!data.success) return c.json({ error: 'imgur upload failed' }, 502);
    return c.json({ url: data.data.link });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

export default app;
