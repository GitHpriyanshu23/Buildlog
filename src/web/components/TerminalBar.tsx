interface Props {
  username: string;
  xHandle: string;
}

export default function TerminalBar({ username, xHandle }: Props) {
  return (
    <div className="terminal-bar" style={{ marginBottom: '16px' }}>
      {/* Window dots */}
      <span style={{ display: 'flex', gap: '5px', marginRight: '10px' }}>
        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#ff5f57', display: 'inline-block' }} />
        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#febc2e', display: 'inline-block' }} />
        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#28c840', display: 'inline-block' }} />
      </span>
      <span style={{ color: 'var(--dim)', fontSize: '12px' }}>
        $ buildlog --user{' '}
        <span style={{ color: 'var(--accent)' }}>{username || '[username]'}</span>
        {xHandle && (
          <> --x <span style={{ color: 'var(--accent)' }}>@{xHandle}</span></>
        )}
        <span className="cursor-blink" style={{ color: 'var(--accent)', marginLeft: 2 }}>█</span>
      </span>
    </div>
  );
}
