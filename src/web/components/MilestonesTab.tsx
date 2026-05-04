import { GitHubRepo } from '../lib/github';

interface Props {
  repos: GitHubRepo[];
}

export default function MilestonesTab({ repos }: Props) {
  // Generate milestones from repos sorted by stars
  const sorted = [...repos].sort((a, b) => b.stargazers_count - a.stargazers_count);
  
  const milestones = [
    ...sorted.slice(0, 3).map(r => ({ status: 'done' as const, text: `launched ${r.name}`, sub: `★ ${r.stargazers_count} stars · ${r.language || 'code'}` })),
    ...sorted.slice(3, 5).map(r => ({ status: 'progress' as const, text: `building ${r.name}`, sub: r.description || 'in progress' })),
    { status: 'planned' as const, text: 'reach 1000 github stars', sub: 'planned' },
    { status: 'planned' as const, text: 'launch v2.0', sub: 'planned' },
    { status: 'planned' as const, text: 'ship open-source toolkit', sub: 'planned' },
  ];

  const statusLabel = { done: 'done', progress: 'in progress', planned: 'planned' };

  return (
    <div style={{ padding: '8px 0' }}>
      {milestones.map((m, i) => (
        <div key={i} style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
          <div style={{ paddingTop: '2px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
            <div className={`milestone-dot ${m.status}`} />
            {i < milestones.length - 1 && (
              <div style={{ width: 1, height: 20, background: 'var(--border)' }} />
            )}
          </div>
          <div>
            <div style={{
              color: m.status === 'done' ? 'var(--accent)' : m.status === 'progress' ? 'var(--text)' : 'var(--dim)',
              fontSize: '13px',
            }}>
              {m.text}
              {m.status === 'done' && <span style={{ color: 'var(--accent)', marginLeft: 6, fontSize: 10 }}>✓</span>}
              {m.status === 'progress' && <span style={{ color: 'var(--dim)', marginLeft: 6, fontSize: 10 }}>●</span>}
            </div>
            <div style={{ color: 'var(--dim)', fontSize: '10px', marginTop: '2px' }}>
              {m.sub} · <span style={{ fontSize: 9 }}>{statusLabel[m.status]}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
