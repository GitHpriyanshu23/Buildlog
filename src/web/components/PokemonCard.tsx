import { useRef, useState, forwardRef, useImperativeHandle } from 'react';
import { GitHubUser, GitHubRepo } from '../lib/github';

interface Props {
  user: GitHubUser;
  repos: GitHubRepo[];
  totalCommits: number;
  streak: number;
  xHandle: string;
  rarity: 'silver' | 'gold';
  locked?: boolean;
  onUnlock?: () => void;
  cardNumber?: string;
}

const PokemonCard = forwardRef<HTMLDivElement, Props>(function PokemonCard({
  user, repos, totalCommits, streak, xHandle, rarity, locked, onUnlock, cardNumber
}, forwardedRef) {
  const cardRef = useRef<HTMLDivElement>(null);
  // Expose the inner card div to parent via forwardRef
  useImperativeHandle(forwardedRef, () => cardRef.current!);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [shinePos, setShinePos] = useState({ x: 50, y: 50 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const dx = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2);
    const dy = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2);
    setTilt({ x: dy * -12, y: dx * 12 });
    setShinePos({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
    setShinePos({ x: 50, y: 50 });
  };

  const isGold = rarity === 'gold';
  const accentColor = isGold ? '#ffd700' : '#c0c0c0';
  const accentDim = isGold ? 'rgba(255,215,0,0.15)' : 'rgba(192,192,192,0.12)';
  const innerBg = isGold
    ? 'linear-gradient(160deg, #1a0e00 0%, #2d1900 50%, #1a0e00 100%)'
    : 'linear-gradient(160deg, #0d0d0d 0%, #181818 50%, #0d0d0d 100%)';

  const topRepos = [...repos]
    .filter(r => !r.fork)
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, 2);

  const hp = Math.min(Math.max(totalCommits, 1), 999);
  const firstName = (user.name || user.login).split(' ')[0].slice(0, 12);
  const initials = firstName.slice(0, 2).toUpperCase();
  const cardNum = cardNumber || '001/999';
  const cityLabel = user.location ? user.location.split(',')[0].slice(0, 15) : 'Internet';

  const move1 = topRepos[0]
    ? { name: topRepos[0].name.slice(0, 18), damage: topRepos[0].stargazers_count || 40, type: '[AI]', desc: topRepos[0].description?.slice(0, 40) || 'ship it' }
    : { name: 'git commit', damage: 40, type: '[GH]', desc: 'daily discipline' };

  const move2 = topRepos[1]
    ? { name: topRepos[1].name.slice(0, 18), damage: topRepos[1].stargazers_count || 20, type: '[GH]', desc: topRepos[1].description?.slice(0, 40) || 'build in public' }
    : { name: 'build in public', damage: Math.max(streak * 2, 20), type: '[𝕏]', desc: 'every day counts' };

  const reposCount = repos.filter(r => !r.fork).length;

  // Card outer styles
  const cardStyle: React.CSSProperties = {
    width: '260px',
    borderRadius: '14px',
    position: 'relative',
    overflow: 'hidden',
    cursor: locked ? 'pointer' : 'default',
    transformStyle: 'preserve-3d',
    transform: `perspective(800px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
    transition: tilt.x === 0 && tilt.y === 0 ? 'transform 0.4s ease' : 'transform 0.05s ease',
    userSelect: 'none',
    flexShrink: 0,
    ...(isGold
      ? {
          background: 'linear-gradient(135deg, #3d2b00 0%, #7a5500 15%, #c8960c 35%, #ffe066 48%, #ffd700 52%, #c8960c 65%, #7a5500 85%, #3d2b00 100%)',
          border: '2.5px solid #ffd700',
          animation: 'goldGlow 2s ease-in-out infinite',
        }
      : {
          background: 'linear-gradient(135deg, #1c1c1c 0%, #2e2e2e 20%, #505050 40%, #666 50%, #505050 60%, #2e2e2e 80%, #1c1c1c 100%)',
          border: '2.5px solid #888',
          animation: 'silverGlow 3s ease-in-out infinite',
        }),
  };

  return (
    <div
      ref={cardRef}
      style={cardStyle}
      onMouseMove={!locked ? handleMouseMove : undefined}
      onMouseLeave={!locked ? handleMouseLeave : undefined}
      onClick={locked && onUnlock ? onUnlock : undefined}
    >
      {/* Shine sweep overlay */}
      {!locked && (
        <div style={{
          position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 3, borderRadius: '14px',
          background: `radial-gradient(ellipse at ${shinePos.x}% ${shinePos.y}%, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.04) 40%, transparent 70%)`,
        }} />
      )}

      {/* Inner content */}
      <div style={{ padding: '10px', position: 'relative', zIndex: 2, boxSizing: 'border-box', width: '100%' }}>

        {/* ── TOP BAR: [BUILDER] Name · RARITY · HP ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '6px', minWidth: 0, boxSizing: 'border-box', width: '100%', overflow: 'hidden' }}>
          {/* BUILDER badge */}
          <span style={{
            background: accentDim, border: `1px solid ${accentColor}`, color: accentColor,
            fontSize: '7px', padding: '1px 4px', borderRadius: '3px', fontWeight: 'bold', flexShrink: 0,
          }}>BUILDER</span>

          {/* Name */}
          <span style={{ color: '#fff', fontSize: '11px', fontWeight: 'bold', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {firstName}
          </span>

          {/* Rarity */}
          <span style={{
            color: accentColor, fontSize: '7px', fontWeight: 'bold', letterSpacing: '0.04em',
            background: 'rgba(0,0,0,0.45)', padding: '1px 4px', borderRadius: '3px', flexShrink: 0, whiteSpace: 'nowrap',
          }}>
            {isGold ? '✦ GOLD 1/1' : '◆ SILVER'}
          </span>

          {/* HP */}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '2px', flexShrink: 0 }}>
            <span style={{ color: accentColor, fontSize: '7px', opacity: 0.7 }}>HP</span>
            <span style={{ color: accentColor, fontSize: '13px', fontWeight: 'bold', lineHeight: 1 }}>{hp}</span>
          </div>
        </div>

        {/* ── IMAGE FRAME ── */}
        <div style={{
          background: innerBg, border: `2px solid ${accentColor}`, borderRadius: '6px',
          marginBottom: '7px', padding: '8px', display: 'flex', flexDirection: 'column',
          alignItems: 'center', gap: '5px', minHeight: '110px', justifyContent: 'center',
        }}>
          <div style={{
            width: '68px', height: '68px', borderRadius: '50%', border: `2px solid ${accentColor}`,
            overflow: 'hidden', background: isGold ? '#3d2b00' : '#181818',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '20px', fontWeight: 'bold', color: accentColor,
          }}>
            {user.avatar_url
              ? <img src={user.avatar_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} crossOrigin="anonymous" />
              : initials}
          </div>
          <div style={{ color: accentColor, fontSize: '8px', opacity: 0.7, textAlign: 'center' }}>
            NO.{cardNum.split('/')[0]} · Indie Hacker · {cityLabel}
          </div>
        </div>

        {/* ── MOVES ── */}
        {[move1, move2].map((move, i) => (
          <div key={i} style={{
            background: accentDim, border: `1px solid ${accentColor}33`,
            borderRadius: '4px', padding: '5px 7px', marginBottom: '4px',
            display: 'flex', alignItems: 'center', gap: '5px',
            boxSizing: 'border-box', width: '100%', overflow: 'hidden',
          }}>
            <span style={{ fontSize: '8px', color: accentColor, background: 'rgba(0,0,0,0.35)', padding: '1px 3px', borderRadius: '2px', flexShrink: 0, whiteSpace: 'nowrap', boxSizing: 'border-box' }}>
              {move.type}
            </span>
            <div style={{ flex: 1, minWidth: 0, overflow: 'hidden', boxSizing: 'border-box' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', overflow: 'hidden' }}>
                <span style={{ color: '#fff', fontSize: '9px', fontWeight: 'bold', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis', minWidth: 0, flex: 1 }}>{move.name}</span>
                <span style={{ color: accentColor, fontSize: '10px', fontWeight: 'bold', flexShrink: 0, marginLeft: '6px', whiteSpace: 'nowrap' }}>{move.damage}</span>
              </div>
              <div style={{ color: 'rgba(255,255,255,0.45)', fontSize: '7px', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{move.desc}</div>
            </div>
          </div>
        ))}

        {/* ── WEAKNESS / RESISTANCE / RETREAT ── */}
        <div style={{
          background: accentDim, border: `1px solid ${accentColor}22`,
          borderRadius: '4px', padding: '4px 7px', marginBottom: '6px',
          display: 'flex', justifyContent: 'space-between', fontSize: '7px',
        }}>
          <span style={{ color: 'rgba(255,255,255,0.5)' }}>weakness: <span style={{ color: '#ff6b6b' }}>[BUG]×2</span></span>
          <span style={{ color: 'rgba(255,255,255,0.5)' }}>resist: <span style={{ color: '#6bff9e' }}>[MEETING]-30</span></span>
          <span style={{ color: 'rgba(255,255,255,0.5)' }}>retreat: <span style={{ color: accentColor }}>{isGold ? '0◆' : '1◆'}</span></span>
        </div>

        {/* ── STATS GRID ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3px', marginBottom: '6px' }}>
          {[
            { label: 'COMMITS', val: totalCommits },
            { label: 'REPOS', val: reposCount },
            { label: 'STREAK', val: `${streak}d` },
            { label: 'STARS', val: repos.reduce((a, r) => a + r.stargazers_count, 0) },
          ].map(s => (
            <div key={s.label} style={{
              background: 'rgba(0,0,0,0.3)', border: `1px solid ${accentColor}22`,
              borderRadius: '3px', padding: '3px 6px',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            }}>
              <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '7px' }}>{s.label}</span>
              <span style={{ color: accentColor, fontSize: '9px', fontWeight: 'bold' }}>{s.val.toLocaleString?.() ?? s.val}</span>
            </div>
          ))}
        </div>

        {/* ── FLAVOR TEXT ── */}
        <div style={{
          color: 'rgba(255,255,255,0.4)', fontSize: '7px', fontStyle: 'italic',
          textAlign: 'center', padding: '3px 2px',
          borderTop: `1px solid ${accentColor}22`, borderBottom: `1px solid ${accentColor}22`,
          marginBottom: '5px',
        }}>
          "{(() => { const bio = user.bio || 'shipping code every day, one commit at a time'; if (bio.length <= 80) return bio; const cut = bio.slice(0, 80); const lastSpace = cut.lastIndexOf(' '); return (lastSpace > 50 ? cut.slice(0, lastSpace) : cut) + '…'; })()}"
        </div>

        {/* ── BADGES ── */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px', justifyContent: 'center', marginBottom: '6px' }}>
          {['#buildinpublic', '#100daysofcode', '#opensrc'].map(b => (
            <span key={b} style={{
              fontSize: '6px', color: accentColor, opacity: 0.6,
              border: `1px solid ${accentColor}33`, padding: '1px 3px', borderRadius: '2px',
            }}>{b}</span>
          ))}
        </div>

        {/* ── FOOTER ── */}
        <div style={{
          borderTop: `1px solid ${accentColor}33`, paddingTop: '4px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <span style={{ color: 'rgba(255,255,255,0.25)', fontSize: '6px' }}>©2026 BuildLog · Illus. Runable AI</span>
          <span style={{ color: accentColor, fontSize: '6px', opacity: 0.7 }}>{isGold ? `${cardNum} ✦` : cardNum}</span>
        </div>
      </div>

      {/* ── LOCKED OVERLAY ── */}
      {locked && (
        <div className="locked-overlay" onClick={onUnlock}>
          <div style={{ fontSize: '32px' }}>🔒</div>
          <div style={{ color: '#ffd700', fontSize: '11px', fontWeight: 'bold', textAlign: 'center', padding: '0 16px' }}>✦ GOLD CARD</div>
          <div style={{ color: 'rgba(255,215,0,0.55)', fontSize: '9px', textAlign: 'center', padding: '0 20px' }}>only 1 exists per profile</div>
          <div style={{ color: 'rgba(255,255,255,0.35)', fontSize: '8px' }}>click to unlock</div>
        </div>
      )}
    </div>
  );
});

export default PokemonCard;
