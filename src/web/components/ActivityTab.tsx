import { useState, useEffect, useRef } from 'react';
import { useTheme } from '../lib/theme';
import { XTweet } from '../lib/github';

interface Props {
  activityMap: Record<string, number>;
  xPosts: number | null;
  xHandle: string;
  xTweets: XTweet[]; // initial tweets (may be empty if handle wasn't set at load time)
}

function buildCalendar(): { weeks: string[][]; monthLabels: { label: string; col: number }[] } {
  const today = new Date();
  const dates: string[] = [];
  for (let i = 181; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    dates.push(d.toISOString().split('T')[0]);
  }
  const firstDay = new Date(dates[0]).getDay();
  const padded: (string | null)[] = [...Array(firstDay).fill(null), ...dates];
  const weeks: string[][] = [];
  for (let i = 0; i < padded.length; i += 7) {
    weeks.push(padded.slice(i, i + 7).map(d => d ?? '') as string[]);
  }
  const monthLabels: { label: string; col: number }[] = [];
  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  let lastMonth = -1;
  weeks.forEach((week, wi) => {
    const firstReal = week.find(d => d);
    if (firstReal) {
      const m = new Date(firstReal).getMonth();
      if (m !== lastMonth) { monthLabels.push({ label: MONTHS[m], col: wi }); lastMonth = m; }
    }
  });
  return { weeks, monthLabels };
}

function getCellColor(count: number, max: number, accentColor: string): string {
  if (!count) return 'transparent';
  const intensity = 0.15 + (count / Math.max(max, 1)) * 0.85;
  const r = parseInt(accentColor.slice(1, 3), 16);
  const g = parseInt(accentColor.slice(3, 5), 16);
  const b = parseInt(accentColor.slice(5, 7), 16);
  if (isNaN(r)) return `rgba(255,255,255,${intensity})`;
  return `rgba(${r},${g},${b},${intensity})`;
}

function timeAgo(dateStr: string) {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const diff = Date.now() - d.getTime();
  const days = Math.floor(diff / 86400000);
  const hrs = Math.floor(diff / 3600000);
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  if (hrs < 24) return `${hrs}h ago`;
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function ActivityTab({ activityMap, xPosts, xHandle, xTweets: initialTweets }: Props) {
  const { accentColor } = useTheme();
  const [tooltip, setTooltip] = useState<{ date: string; count: number; x: number; y: number } | null>(null);
  const [viewMode, setViewMode] = useState<'github' | 'xposts'>('github');
  const [tweets, setTweets] = useState<XTweet[]>(initialTweets);
  const [tweetsLoading, setTweetsLoading] = useState(false);
  const [tweetsError, setTweetsError] = useState('');
  const [tweetsFetched, setTweetsFetched] = useState(initialTweets.length > 0);
  const fetchedForHandle = useRef('');

  // Lazy-fetch tweets when xposts view is opened
  useEffect(() => {
    if (viewMode !== 'xposts' || !xHandle) return;
    const handle = xHandle.replace('@', '');
    // Already fetched for this handle
    if (fetchedForHandle.current === handle && tweetsFetched) return;
    setTweetsLoading(true);
    setTweetsError('');
    fetchedForHandle.current = handle;
    fetch(`/api/xtweets/${handle}`)
      .then(r => r.json())
      .then((data: { tweets?: XTweet[]; error?: string }) => {
        setTweets(data.tweets ?? []);
        setTweetsFetched(true);
        setTweetsLoading(false);
      })
      .catch(() => {
        setTweetsError('Failed to load posts');
        setTweetsLoading(false);
        setTweetsFetched(true);
      });
  }, [viewMode, xHandle]);

  const { weeks, monthLabels } = buildCalendar();
  const allCounts = Object.values(activityMap);
  const max = Math.max(...allCounts, 1);
  const totalGithubActivity = allCounts.reduce((a, b) => a + b, 0);
  const activeDays = Object.keys(activityMap).filter(d => activityMap[d] > 0).length;
  const levels = [0, 0.2, 0.45, 0.7, 1.0];

  return (
    <div style={{ padding: '4px 0' }}>
      {/* Header + toggle */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <div style={{ color: 'var(--text)', fontSize: '12px', fontWeight: 'bold' }}>contribution activity</div>
          <div style={{ color: 'var(--dim)', fontSize: '10px', marginTop: '2px' }}>last 26 weeks · hover cells for details</div>
        </div>
        <div style={{ display: 'flex', gap: '4px' }}>
          {(['github', 'xposts'] as const).map(m => (
            <button key={m} onClick={() => setViewMode(m)} style={{
              background: viewMode === m ? 'var(--accent-dim)' : 'transparent',
              border: `1px solid ${viewMode === m ? 'var(--accent)' : 'var(--border)'}`,
              color: viewMode === m ? 'var(--accent)' : 'var(--dim)',
              padding: '3px 10px', fontSize: '10px', cursor: 'pointer',
            }}>
              {m === 'github' ? '[github]' : '[+ x posts]'}
            </button>
          ))}
        </div>
      </div>

      {/* ── HEATMAP ── */}
      <div style={{ overflowX: 'auto', paddingBottom: '4px' }}>
        <div style={{ display: 'inline-block', minWidth: 'max-content' }}>
          {/* Month labels */}
          <div style={{ display: 'flex', marginLeft: '28px', marginBottom: '4px' }}>
            {weeks.map((_, wi) => {
              const lbl = monthLabels.find(m => m.col === wi);
              return <div key={wi} style={{ width: '15px', fontSize: '8px', color: 'var(--dim)', flexShrink: 0 }}>{lbl ? lbl.label : ''}</div>;
            })}
          </div>
          <div style={{ display: 'flex' }}>
            {/* Day labels */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', marginRight: '4px' }}>
              {DAYS.map((d, i) => (
                <div key={d} style={{ width: '24px', height: '12px', fontSize: '8px', color: 'var(--dim)', display: 'flex', alignItems: 'center', opacity: i % 2 === 0 ? 0 : 0.7 }}>{d}</div>
              ))}
            </div>
            {/* Cells */}
            <div style={{ display: 'flex', gap: '3px' }}>
              {weeks.map((week, wi) => (
                <div key={wi} style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  {week.map((date, di) => {
                    if (!date) return <div key={di} style={{ width: '12px', height: '12px' }} />;
                    const count = activityMap[date] || 0;
                    return (
                      <div key={date} style={{
                        width: '12px', height: '12px', borderRadius: '2px',
                        background: count > 0 ? getCellColor(count, max, accentColor) : 'var(--surface2)',
                        border: `1px solid ${count > 0 ? accentColor + '33' : 'var(--border)'}`,
                        cursor: 'pointer', transition: 'transform 0.1s', position: 'relative',
                      }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'scale(1.6)'; (e.currentTarget as HTMLElement).style.zIndex = '10'; setTooltip({ date, count, x: e.clientX, y: e.clientY }); }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = 'scale(1)'; (e.currentTarget as HTMLElement).style.zIndex = '0'; setTooltip(null); }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          {/* Legend */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '10px', marginLeft: '28px' }}>
            <span style={{ color: 'var(--dim)', fontSize: '9px' }}>less</span>
            {levels.map((intensity, i) => (
              <div key={i} style={{
                width: '12px', height: '12px', borderRadius: '2px',
                background: intensity === 0 ? 'var(--surface2)' : getCellColor(Math.round(intensity * max), max, accentColor),
                border: `1px solid ${intensity > 0 ? accentColor + '44' : 'var(--border)'}`,
              }} />
            ))}
            <span style={{ color: 'var(--dim)', fontSize: '9px' }}>more</span>
          </div>
        </div>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div style={{ position: 'fixed', left: tooltip.x + 12, top: tooltip.y - 32, background: 'var(--surface)', border: '1px solid var(--border)', padding: '4px 8px', fontSize: '10px', color: 'var(--text)', zIndex: 999, pointerEvents: 'none', whiteSpace: 'nowrap' }}>
          <span style={{ color: 'var(--accent)' }}>{tooltip.count}</span> commit{tooltip.count !== 1 ? 's' : ''} · {tooltip.date}
        </div>
      )}

      {/* ── STATS BAR ── */}
      <div style={{ display: 'flex', gap: '24px', marginTop: '16px', padding: '12px 16px', background: 'var(--surface2,#111)', border: '1px solid var(--border)', flexWrap: 'wrap' }}>
        <div>
          <div style={{ color: 'var(--dim)', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '3px' }}>github commits</div>
          <div style={{ color: 'var(--accent)', fontSize: '18px', fontWeight: 'bold', lineHeight: 1 }}>{totalGithubActivity.toLocaleString()}</div>
          <div style={{ color: 'var(--dim)', fontSize: '9px', marginTop: '2px' }}>in view window</div>
        </div>
        <div>
          <div style={{ color: 'var(--dim)', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '3px' }}>active days</div>
          <div style={{ color: 'var(--accent)', fontSize: '18px', fontWeight: 'bold', lineHeight: 1 }}>{activeDays}</div>
          <div style={{ color: 'var(--dim)', fontSize: '9px', marginTop: '2px' }}>of 182</div>
        </div>
        <div>
          <div style={{ color: 'var(--dim)', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '3px' }}>avg / week</div>
          <div style={{ color: 'var(--accent)', fontSize: '18px', fontWeight: 'bold', lineHeight: 1 }}>{(totalGithubActivity / 26).toFixed(1)}</div>
          <div style={{ color: 'var(--dim)', fontSize: '9px', marginTop: '2px' }}>commits</div>
        </div>
        <div style={{ borderLeft: '1px solid var(--border)', paddingLeft: '24px', marginLeft: '8px' }}>
          <div style={{ color: 'var(--dim)', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '3px' }}>𝕏 total posts</div>
          <div style={{ color: xPosts !== null ? 'var(--accent)' : 'var(--dim)', fontSize: '18px', fontWeight: 'bold', lineHeight: 1 }}>
            {xPosts !== null ? xPosts.toLocaleString() : '—'}
          </div>
          <div style={{ color: 'var(--dim)', fontSize: '9px', marginTop: '2px' }}>{xHandle ? `@${xHandle}` : 'no x handle'}</div>
        </div>
      </div>

      {/* ── RECENT X POSTS (when [+ x posts] active) ── */}
      {viewMode === 'xposts' && (
        <div style={{ marginTop: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <span style={{ color: 'var(--accent)', fontSize: '11px', fontWeight: 'bold' }}>𝕏 recent posts</span>
            {xHandle && <span style={{ color: 'var(--dim)', fontSize: '10px' }}>@{xHandle}</span>}
          </div>

          {!xHandle ? (
            <div style={{ color: 'var(--dim)', fontSize: '11px', padding: '20px', textAlign: 'center', border: '1px solid var(--border)', background: 'var(--surface)' }}>
              enter your x handle above to see recent posts
            </div>
          ) : tweetsLoading ? (
            <div style={{ color: 'var(--dim)', fontSize: '11px', padding: '20px', textAlign: 'center', border: '1px solid var(--border)', background: 'var(--surface)' }}>
              <div style={{ marginBottom: '4px' }}>⟳ fetching posts...</div>
              <div style={{ fontSize: '9px' }}>from x.com</div>
            </div>
          ) : tweetsError ? (
            <div style={{ color: 'var(--dim)', fontSize: '11px', padding: '20px', textAlign: 'center', border: '1px solid var(--border)', background: 'var(--surface)' }}>
              {tweetsError}
            </div>
          ) : tweets.length === 0 ? (
            <div style={{ color: 'var(--dim)', fontSize: '11px', padding: '20px', textAlign: 'center', border: '1px solid var(--border)', background: 'var(--surface)' }}>
              <div style={{ marginBottom: '4px' }}>no recent posts found</div>
              <div style={{ fontSize: '9px' }}>@{xHandle} may be private, new, or inactive</div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              {tweets.map((tweet, i) => (
                <a key={i} href={tweet.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
                  <div style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderLeft: `3px solid var(--accent)`,
                    padding: '12px 14px',
                    height: '100%',
                    boxSizing: 'border-box',
                    transition: 'border-color 0.15s',
                    cursor: 'pointer',
                  }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent)'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)'}
                  >
                    {/* Header */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <span style={{ color: 'var(--accent)', fontSize: '11px', fontWeight: 'bold' }}>@{xHandle}</span>
                      <span style={{ color: 'var(--dim)', fontSize: '10px' }}>{timeAgo(tweet.date)}</span>
                    </div>

                    {/* Tweet text */}
                    <div style={{ color: 'var(--text)', fontSize: '11px', lineHeight: '1.6', marginBottom: '10px', wordBreak: 'break-word', flex: 1 }}>
                      {tweet.text || <span style={{ color: 'var(--dim)' }}>[media post]</span>}
                    </div>

                    {/* Media thumbnail */}
                    {tweet.mediaUrl && (
                      <div style={{ marginBottom: '10px', borderRadius: '4px', overflow: 'hidden', border: `1px solid var(--border)` }}>
                        <img
                          src={tweet.mediaUrl}
                          alt="tweet media"
                          style={{ width: '100%', display: 'block', maxHeight: '120px', objectFit: 'cover' }}
                          onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                        />
                      </div>
                    )}

                    {/* Stats */}
                    <div style={{ display: 'flex', gap: '12px', fontSize: '10px', color: 'var(--dim)' }}>
                      <span>♥ {tweet.likes.toLocaleString()}</span>
                      <span>↺ {tweet.retweets.toLocaleString()}</span>
                      <span>↩ {tweet.replies.toLocaleString()}</span>
                      <span style={{ marginLeft: 'auto', color: 'var(--accent)', opacity: 0.6 }}>↗</span>
                    </div>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
