import { GitHubUser } from '../lib/github';

interface Props {
  user: GitHubUser;
  xHandle: string;
  tags: string[];
  onShareCard: () => void;
}

function getInitials(name: string, login: string) {
  const n = name || login;
  return n.split(' ').map(x => x[0]).join('').toUpperCase().slice(0, 2);
}

export default function ProfileCard({ user, xHandle, tags, onShareCard }: Props) {
  return (
    <div style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      padding: '20px',
      marginBottom: '16px',
      position: 'relative',
    }}>
      {/* Share button top-right */}
      <button
        className="term-btn"
        onClick={onShareCard}
        style={{ position: 'absolute', top: '16px', right: '16px', fontSize: '11px' }}
      >
        𝕏 share card
      </button>

      <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', paddingRight: '120px' }}>
        {/* Avatar */}
        <div className="avatar-circle">
          {user.avatar_url ? (
            <img src={user.avatar_url} alt={user.login} />
          ) : (
            getInitials(user.name, user.login)
          )}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: '16px', fontWeight: 'bold', color: 'var(--text)', marginBottom: '2px' }}>
            {user.name || user.login}
          </div>
          <div style={{ color: 'var(--dim)', fontSize: '12px', marginBottom: '6px' }}>
            <a href={user.html_url} target="_blank" rel="noopener" style={{ color: 'var(--accent)', textDecoration: 'none' }}>
              github.com/{user.login}
            </a>
            {xHandle && (
              <>
                {' '}·{' '}
                <a href={`https://x.com/${xHandle}`} target="_blank" rel="noopener" style={{ color: 'var(--accent)', textDecoration: 'none' }}>
                  @{xHandle}
                </a>
              </>
            )}
            {user.location && (
              <> · {user.location}</>
            )}
          </div>
          {user.bio && (
            <div style={{ color: 'var(--dim)', fontSize: '12px', marginBottom: '10px', maxWidth: '480px' }}>
              {user.bio}
            </div>
          )}
          {/* Tags */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {tags.map(tag => (
              <span key={tag} className="tag-badge">{tag}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
