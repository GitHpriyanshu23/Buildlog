interface Props {
  commits: number;
  projects: number;
  xFollowers: number | null;
  xPosts: number | null;
  streak: number;
}

function StatCard({
  label, value, unit, loading,
}: {
  label: string;
  value: string | number | null;
  unit?: string;
  loading?: boolean;
}) {
  return (
    <div className="stat-card" style={{ minWidth: 0, flex: '1 1 120px' }}>
      <div style={{
        color: 'var(--dim)',
        fontSize: '9px',
        marginBottom: '6px',
        textTransform: 'uppercase',
        letterSpacing: '0.12em',
      }}>
        {label}
      </div>
      <div style={{
        color: value !== null ? 'var(--accent)' : 'var(--dim)',
        fontSize: value !== null && String(value).length > 5 ? '18px' : '24px',
        fontWeight: 'bold',
        lineHeight: 1,
      }}>
        {value !== null ? (
          <>
            {typeof value === 'number' ? value.toLocaleString() : value}
            {unit && (
              <span style={{ fontSize: '11px', color: 'var(--dim)', marginLeft: '3px' }}>
                {unit}
              </span>
            )}
          </>
        ) : (
          <span style={{ fontSize: '14px' }}>—</span>
        )}
      </div>
    </div>
  );
}

export default function StatsRow({ commits, projects, xFollowers, xPosts, streak }: Props) {
  return (
    <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
      <StatCard label="total commits" value={commits || null} />
      <StatCard label="projects" value={projects || null} />
      <StatCard label="x followers" value={xFollowers} />
      <StatCard label="x posts" value={xPosts} />
      <StatCard label="streak" value={streak || null} unit="days" />
    </div>
  );
}
