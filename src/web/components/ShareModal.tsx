import { useState, useRef, useCallback } from 'react';
import PokemonCard from './PokemonCard';
import { GitHubUser, GitHubRepo } from '../lib/github';
import { captureCard, copyImageToClipboard, downloadPng, uploadForShare } from '../lib/captureCard';

interface Props {
  user: GitHubUser;
  repos: GitHubRepo[];
  totalCommits: number;
  streak: number;
  xHandle: string;
  onClose: () => void;
}

type BtnState = 'idle' | 'loading' | 'done' | 'error';

function useAction() {
  const [state, setState] = useState<BtnState>('idle');
  const [msg, setMsg] = useState('');
  const run = useCallback(async (fn: () => Promise<void>) => {
    setState('loading');
    setMsg('');
    try {
      await fn();
      setState('done');
      setTimeout(() => setState('idle'), 2500);
    } catch (e: any) {
      console.error(e);
      setMsg(e?.message || 'failed');
      setState('error');
      setTimeout(() => { setState('idle'); setMsg(''); }, 3000);
    }
  }, []);
  return { state, msg, run };
}

interface CardBlockProps {
  label: string;
  labelColor?: string;
  cardNode: React.ReactNode;
  rarity: 'silver' | 'gold';
  cardNumber: string;
  user: GitHubUser;
  repos: GitHubRepo[];
  totalCommits: number;
  streak: number;
  projects: number;
  disabled?: boolean;
}

function CardBlock({ label, labelColor, cardNode, rarity, cardNumber, user, repos, totalCommits, streak, projects, disabled }: CardBlockProps) {
  const copy = useAction();
  const dl = useAction();
  const share = useAction();
  const isGold = rarity === 'gold';

  async function capture() {
    return captureCard({ user, repos, totalCommits, streak, rarity, cardNumber });
  }

  async function handleCopy() {
    const { blob } = await capture();
    await copyImageToClipboard(blob);
  }

  async function handleDownload() {
    const { blob } = await capture();
    downloadPng(blob, `buildlog-${user.login}-${rarity}.png`);
  }

  async function handleShare() {
    const { dataUrl } = await capture();
    const imgUrl = await uploadForShare(dataUrl);
    const rarityLabel = isGold ? '✦ gold card (1/1)' : '◆ silver card';
    const tweetText =
      `my build in public card ${rarityLabel}\n` +
      `${totalCommits.toLocaleString()} commits · ${projects} projects · ${streak}d streak\n` +
      `#buildinpublic #100daysofcode`;
    const params = new URLSearchParams({ text: tweetText });
    if (imgUrl) params.set('url', imgUrl);
    window.open(`https://twitter.com/intent/tweet?${params.toString()}`, '_blank', 'noopener,noreferrer');
  }

  const accentStyle: React.CSSProperties = isGold ? { borderColor: '#ffd700', color: '#ffd700' } : {};

  function label3(a: ReturnType<typeof useAction>, idle: string, load: string, done: string) {
    if (a.state === 'loading') return load;
    if (a.state === 'done') return done;
    if (a.state === 'error') return `✕ ${a.msg.slice(0, 22)}`;
    return idle;
  }

  const btnColor = (a: ReturnType<typeof useAction>): React.CSSProperties => {
    if (a.state === 'done') return { borderColor: '#00ff41', color: '#00ff41' };
    if (a.state === 'error') return { borderColor: '#ff4444', color: '#ff4444' };
    return accentStyle;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
      <div style={{ fontSize: '9px', color: labelColor || 'var(--dim)', letterSpacing: '0.12em', fontWeight: 'bold' }}>{label}</div>
      {cardNode}
      <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', justifyContent: 'center' }}>
        <button className="term-btn" disabled={disabled || copy.state === 'loading'} onClick={() => copy.run(handleCopy)} style={{ ...btnColor(copy), fontSize: '10px' }}>
          {label3(copy, '⎘ copy img', '⟳', '✓ copied!')}
        </button>
        <button className="term-btn" disabled={disabled || dl.state === 'loading'} onClick={() => dl.run(handleDownload)} style={{ ...btnColor(dl), fontSize: '10px' }}>
          {label3(dl, '↓ download', '⟳ rendering…', '✓ saved!')}
        </button>
        <button className="term-btn" disabled={disabled || share.state === 'loading'} onClick={() => share.run(handleShare)} style={{ ...btnColor(share), fontSize: '10px' }}>
          {label3(share, isGold ? '𝕏 share gold' : '𝕏 share', '⟳ uploading…', '✓ opening 𝕏')}
        </button>
      </div>
    </div>
  );
}

export default function ShareModal({ user, repos, totalCommits, streak, xHandle, onClose }: Props) {
  const [goldUnlocked, setGoldUnlocked] = useState(false);
  const silverRef = useRef<HTMLDivElement>(null);
  const goldRef = useRef<HTMLDivElement>(null);

  const username = user.login;
  const projects = repos.filter(r => !r.fork).length;
  const cardNum = String(
    username.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 900 + 100
  ).padStart(3, '0');

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        maxWidth: '680px',
        width: '100%',
        maxHeight: '92vh',
        overflowY: 'auto',
        padding: '20px 24px',
        position: 'relative',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '18px' }}>
          <div>
            <div style={{ color: 'var(--accent)', fontSize: '13px', fontWeight: 'bold' }}>𝕏 share your card</div>
            <div style={{ color: 'var(--dim)', fontSize: '10px', marginTop: '2px' }}>capture · download · share as pokémon TCG card</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: '1px solid var(--border)', color: 'var(--dim)', cursor: 'pointer', padding: '4px 10px', fontSize: '11px' }}>✕</button>
        </div>

        {/* Both cards SIDE BY SIDE */}
        <div style={{ display: 'flex', gap: '20px', justifyContent: 'center', alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: '20px' }}>
          <CardBlock
            label="◆ SILVER"
            cardNode={<PokemonCard ref={silverRef} user={user} repos={repos} totalCommits={totalCommits} streak={streak} xHandle={xHandle} rarity="silver" cardNumber={`${cardNum}/999`} />}
            rarity="silver"
            cardNumber={`${cardNum}/999`}
            user={user} repos={repos} totalCommits={totalCommits} streak={streak} projects={projects}
          />
          <CardBlock
            label="✦ GOLD · 1/1"
            labelColor={goldUnlocked ? '#ffd700' : 'var(--dim)'}
            cardNode={<PokemonCard ref={goldRef} user={user} repos={repos} totalCommits={totalCommits} streak={streak} xHandle={xHandle} rarity="gold" locked={!goldUnlocked} onUnlock={() => setGoldUnlocked(true)} cardNumber={`${cardNum}/1`} />}
            rarity="gold"
            cardNumber={`${cardNum}/1`}
            user={user} repos={repos} totalCommits={totalCommits} streak={streak} projects={projects}
            disabled={!goldUnlocked}
          />
        </div>

        {/* How to share note */}
        <div style={{ background: 'var(--surface2,#111)', border: '1px solid var(--border)', padding: '10px 14px', marginBottom: '12px', fontSize: '10px', color: 'var(--dim)', lineHeight: 1.9 }}>
          <div style={{ color: 'var(--accent)', fontSize: '9px', letterSpacing: '0.1em', marginBottom: '4px' }}>HOW TO SHARE</div>
          <div><span style={{ color: 'var(--text)' }}>↓ download</span> — saves card PNG to your device</div>
          <div><span style={{ color: 'var(--text)' }}>⎘ copy img</span> — copies card to clipboard → paste into X composer</div>
          <div><span style={{ color: 'var(--text)' }}>𝕏 share</span> — uploads card to imgur + opens X with card embedded as image</div>
        </div>

        {/* Tweet preview */}
        <div style={{ background: 'var(--surface2,#111)', border: '1px solid var(--border)', padding: '10px 14px' }}>
          <div style={{ color: 'var(--dim)', fontSize: '9px', letterSpacing: '0.1em', marginBottom: '6px' }}>TWEET PREVIEW</div>
          <pre style={{ color: 'var(--text)', fontSize: '11px', lineHeight: 1.7, margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'monospace' }}>
{`my build in public card ${goldUnlocked ? '✦ gold card (1/1)' : '◆ silver card'}
${totalCommits.toLocaleString()} commits · ${projects} projects · ${streak}d streak
#buildinpublic #100daysofcode
[card image attached]`}
          </pre>
        </div>
      </div>
    </div>
  );
}
