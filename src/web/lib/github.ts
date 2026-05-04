export interface GitHubUser {
  login: string;
  name: string;
  bio: string;
  avatar_url: string;
  public_repos: number;
  followers: number;
  following: number;
  location: string;
  html_url: string;
  twitter_username?: string;
}

export interface GitHubRepo {
  name: string;
  description: string;
  stargazers_count: number;
  forks_count: number;
  language: string;
  html_url: string;
  pushed_at: string;
  updated_at: string;
  fork: boolean;
}

export interface GitHubCommit {
  sha: string;
  commit: {
    message: string;
    author: { name: string; date: string };
  };
}

export interface GitHubEvent {
  type: string;
  created_at: string;
  repo: { name: string };
  payload: {
    commits?: { sha: string; message: string }[];
    size?: number;
    distinct_size?: number;
  };
}

export interface XProfile {
  handle: string;
  followers: number | null;
  statusesCount: number | null;
  name: string | null;
  bio: string | null;
}

export interface XTweet {
  id: string;
  text: string;
  date: string;
  likes: number;
  retweets: number;
  replies: number;
  mediaUrl: string | null;
  url: string;
}

export interface ProcessedData {
  user: GitHubUser;
  repos: GitHubRepo[];
  recentCommits: { sha: string; message: string; date: string; repo: string }[];
  totalCommits: number;
  streak: number;
  activityMap: Record<string, number>;
  topRepos: GitHubRepo[];
  xProfile: XProfile | null;
  xTweets: XTweet[];
}

// Try browser-direct first (own IP = own 60 req/hr quota)
// On rate limit → fall back to backend proxy (cached, optional token)
async function gh(path: string): Promise<any> {
  const accept = path.includes('/search/')
    ? 'application/vnd.github.cloak-preview+json'
    : 'application/vnd.github.v3+json';

  // 1. Try direct browser call
  const directRes = await fetch(`https://api.github.com${path}`, {
    headers: { Accept: accept },
  }).catch(() => null);

  if (directRes && directRes.ok) return directRes.json();

  // 2. Rate limited or failed → try backend proxy (has caching + optional token)
  const proxyRes = await fetch(`/api/gh${path}`).catch(() => null);
  if (proxyRes && proxyRes.ok) return proxyRes.json();

  // 3. Both failed — check what error we got
  const errRes = directRes || proxyRes;
  if (!errRes) throw new Error('Network error — check your connection');

  const errData = await errRes.json().catch(() => ({})) as any;
  const msg: string = errData?.message || '';

  if (errRes.status === 404 || msg.includes('Not Found')) {
    const username = path.split('/')[2] || path;
    throw new Error(`GitHub user "${username}" not found`);
  }
  if (msg.includes('rate limit') || errRes.status === 403 || errRes.status === 429) {
    throw new Error('GitHub rate limit hit — too many lookups from this server. Try again in a few minutes.');
  }
  throw new Error(msg || `GitHub API error ${errRes.status}`);
}

async function fetchGitHubUser(username: string): Promise<GitHubUser> {
  return gh(`/users/${username}`);
}

async function fetchGitHubRepos(username: string): Promise<GitHubRepo[]> {
  const repos: GitHubRepo[] = await gh(`/users/${username}/repos?sort=pushed&per_page=100`);
  return repos.filter(r => !r.fork).slice(0, 50);
}

async function fetchGitHubEvents(username: string): Promise<GitHubEvent[]> {
  try {
    return await gh(`/users/${username}/events/public?per_page=100`);
  } catch {
    return [];
  }
}

async function fetchRepoCommits(
  username: string, repo: string, since: string
): Promise<{ sha: string; message: string; date: string; repo: string }[]> {
  try {
    const data: GitHubCommit[] = await gh(
      `/repos/${username}/${repo}/commits?author=${username}&since=${since}&per_page=100`
    );
    if (!Array.isArray(data)) return [];
    return data.map(c => ({
      sha: c.sha.slice(0, 7),
      message: c.commit.message.split('\n')[0].slice(0, 80),
      date: c.commit.author.date,
      repo,
    }));
  } catch {
    return [];
  }
}

async function fetchTotalCommits(username: string): Promise<number> {
  try {
    const data = await gh(`/search/commits?q=author:${username}&per_page=1`);
    return data.total_count ?? 0;
  } catch {
    return 0;
  }
}

async function fetchXProfile(handle: string): Promise<XProfile | null> {
  if (!handle) return null;
  try {
    const res = await fetch(`/api/xprofile/${handle.replace('@', '')}`);
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

async function fetchXTweets(handle: string): Promise<XTweet[]> {
  if (!handle) return [];
  try {
    const res = await fetch(`/api/xtweets/${handle.replace('@', '')}`);
    if (!res.ok) return [];
    const data = await res.json() as { tweets?: XTweet[] };
    return data.tweets ?? [];
  } catch {
    return [];
  }
}

// ── main ──────────────────────────────────────────────────────

export async function processGitHubData(
  username: string,
  xHandle?: string
): Promise<ProcessedData> {
  const [user, repos, events] = await Promise.all([
    fetchGitHubUser(username),
    fetchGitHubRepos(username),
    fetchGitHubEvents(username),
  ]);

  const resolvedXHandle = xHandle || user.twitter_username || '';

  const since = new Date(Date.now() - 180 * 86400000).toISOString();
  const topRecentRepos = [...repos]
    .sort((a, b) => new Date(b.pushed_at).getTime() - new Date(a.pushed_at).getTime())
    .slice(0, 5)
    .map(r => r.name);

  const [commitArrays, totalCommits, xProfile, xTweets] = await Promise.all([
    Promise.all(topRecentRepos.map(r => fetchRepoCommits(username, r, since))),
    fetchTotalCommits(username),
    fetchXProfile(resolvedXHandle),
    fetchXTweets(resolvedXHandle),
  ]);

  const recentCommits = commitArrays
    .flat()
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 40);

  // Build activity map from push events
  const activityMap: Record<string, number> = {};
  for (const event of events) {
    if (event.type === 'PushEvent') {
      const date = event.created_at.split('T')[0];
      const count = event.payload.distinct_size ?? event.payload.size ?? 1;
      activityMap[date] = (activityMap[date] || 0) + Math.max(count, 1);
    }
  }
  // Fill gaps with fetched commits
  for (const c of recentCommits) {
    const date = c.date.split('T')[0];
    if (!activityMap[date]) activityMap[date] = 1;
  }

  // Streak: consecutive days
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split('T')[0];
    if (activityMap[key]) streak++;
    else if (i > 0) break;
  }

  const topRepos = [...repos]
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, 5);

  return {
    user: { ...user, twitter_username: resolvedXHandle || user.twitter_username },
    repos,
    recentCommits,
    totalCommits,
    streak,
    activityMap,
    topRepos,
    xProfile,
    xTweets,
  };
}
