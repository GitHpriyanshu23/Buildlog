import { THEMES, useTheme } from '../lib/theme';

export default function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  return (
    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
      {THEMES.map(t => (
        <button
          key={t.id}
          className={`theme-dot ${theme === t.id ? 'active' : ''}`}
          style={{ background: t.color }}
          title={t.label}
          onClick={() => setTheme(t.id)}
        />
      ))}
    </div>
  );
}
