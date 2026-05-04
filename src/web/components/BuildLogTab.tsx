import { GitHubRepo } from '../lib/github';

interface Props {
  repos: GitHubRepo[];
  xHandle: string;
  username: string;
}

function timeAgo(dateStr: string) {
  const d = new Date(dateStr);
  const diff = Date.now() - d.getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days}d ago`;
}

export default function BuildLogTab({ repos, xHandle, username }: Props) {
  if (!repos.length) {
    return (
      <div style={{ color: 'var(--dim)', padding: '24px 0', textAlign: 'center', fontSize: '12px' }}>
        no public repos found
      </div>
    );
  }

  return (
    <div>
      {repos.slice(0, 15).map((repo, i) => (
        <div key={i} className="build-post">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
            <span style={{ color: 'var(--accent)', fontSize: '11px' }}>
              @{xHandle || username}
            </span>
            <span style={{ color: 'var(--dim)', fontSize: '10px' }}>
              {timeAgo(repo.pushed_at)}
            </span>
          </div>
          <div style={{ color: 'var(--text)', fontSize: '13px', marginBottom: '8px' }}>
            <a href={repo.html_url} target="_blank" rel="noopener"
              style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 'bold' }}>
              [{repo.name}]
            </a>
            {' '}{repo.description || 'no description'}
          </div>
          {repo.language && (
            <div style={{ display: 'flex', gap: '16px', fontSize: '10px', color: 'var(--dim)' }}>
              <span>★ {repo.stargazers_count}</span>
              <span>⑂ {repo.forks_count}</span>
              <span style={{ color: 'var(--accent)' }}>{repo.language}</span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
