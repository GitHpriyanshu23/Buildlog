interface Commit {
  sha: string;
  message: string;
  date: string;
  repo: string;
}

interface Props {
  commits: Commit[];
}

function timeAgo(dateStr: string) {
  const d = new Date(dateStr);
  const diff = Date.now() - d.getTime();
  const h = Math.floor(diff / 3600000);
  const min = Math.floor(diff / 60000);
  const days = Math.floor(diff / 86400000);
  if (min < 60) return `${min}m ago`;
  if (h < 24) return `${h}h ago`;
  return `${days}d ago`;
}

export default function CommitsTab({ commits }: Props) {
  if (!commits.length) {
    return (
      <div style={{ color: 'var(--dim)', padding: '24px 0', textAlign: 'center', fontSize: '12px' }}>
        no recent commits found
      </div>
    );
  }
  return (
    <div style={{ fontFamily: 'monospace' }}>
      {commits.map((c, i) => (
        <div key={i} className="commit-row">
          <span style={{ color: 'var(--accent)', fontSize: '11px', flexShrink: 0, width: '52px' }}>
            {c.sha}
          </span>
          <span style={{ color: 'var(--dim)', fontSize: '10px', flexShrink: 0, width: '70px' }}>
            [{c.repo.slice(0, 10)}]
          </span>
          <span style={{ color: 'var(--text)', fontSize: '12px', flex: 1, wordBreak: 'break-word' }}>
            {c.message}
          </span>
          <span style={{ color: 'var(--dim)', fontSize: '10px', flexShrink: 0, textAlign: 'right', minWidth: '60px' }}>
            {timeAgo(c.date)}
          </span>
        </div>
      ))}
    </div>
  );
}
