import { useState, useEffect } from 'react';

interface Props {
  onGenerate: (username: string, xHandle: string) => void;
  loading: boolean;
  initialUsername?: string;
  initialXHandle?: string;
}

export default function InputBar({ onGenerate, loading, initialUsername = '', initialXHandle = '' }: Props) {
  const [username, setUsername] = useState(initialUsername);
  const [xHandle, setXHandle] = useState(initialXHandle);

  // Sync when parent detects X handle from GitHub profile
  useEffect(() => {
    if (initialXHandle && !xHandle) setXHandle(initialXHandle);
  }, [initialXHandle]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim()) {
      onGenerate(username.trim(), xHandle.trim().replace('@', ''));
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{
      background: 'var(--surface)',
      border: '1px solid var(--border)',
      padding: '12px 16px',
      display: 'flex',
      gap: '8px',
      alignItems: 'center',
      flexWrap: 'wrap',
      marginBottom: '16px',
    }}>
      <span style={{ color: 'var(--accent)', fontSize: '12px', flexShrink: 0 }}>$</span>
      <input
        className="term-input"
        style={{ flex: '1', minWidth: '140px', maxWidth: '200px' }}
        placeholder="github username"
        value={username}
        onChange={e => setUsername(e.target.value)}
        spellCheck={false}
        autoComplete="off"
      />
      <span style={{ color: 'var(--dim)', fontSize: '12px', flexShrink: 0 }}>@x:</span>
      <input
        className="term-input"
        style={{
          flex: '1', minWidth: '120px', maxWidth: '160px',
          // Highlight if empty and we have a username (prompt user to fill)
          borderColor: username && !xHandle ? 'var(--accent)' : undefined,
          opacity: 1,
        }}
        placeholder="x handle (for followers)"
        value={xHandle}
        onChange={e => setXHandle(e.target.value)}
        spellCheck={false}
        autoComplete="off"
      />
      <button type="submit" className="term-btn" disabled={loading || !username.trim()}>
        {loading ? '⟳ loading...' : '→ generate'}
      </button>
    </form>
  );
}
