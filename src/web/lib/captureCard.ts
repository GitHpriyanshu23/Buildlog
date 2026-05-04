import type { GitHubUser, GitHubRepo } from './github';

export interface CaptureResult {
  blob: Blob;
  dataUrl: string;
}

// ── Build a self-contained HTML string for the card ──────────────────────────
// Pure inline styles, no CSS classes, no external dependencies.
// This is what gets rendered into the isolated iframe for capture.

function esc(s: string): string {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

export function buildCardHtml(opts: {
  user: GitHubUser;
  repos: GitHubRepo[];
  totalCommits: number;
  streak: number;
  rarity: 'silver' | 'gold';
  cardNumber: string;
  fontFaceCSS: string;
}): string {
  const { user, repos, totalCommits, streak, rarity, cardNumber, fontFaceCSS } = opts;
  const isGold = rarity === 'gold';
  const accentColor = isGold ? '#ffd700' : '#c0c0c0';
  const accentDim   = isGold ? 'rgba(255,215,0,0.15)' : 'rgba(192,192,192,0.12)';
  const innerBg     = isGold
    ? 'linear-gradient(160deg,#1a0e00 0%,#2d1900 50%,#1a0e00 100%)'
    : 'linear-gradient(160deg,#0d0d0d 0%,#181818 50%,#0d0d0d 100%)';
  const outerBg     = isGold
    ? 'linear-gradient(135deg,#3d2b00 0%,#7a5500 15%,#c8960c 35%,#ffe066 48%,#ffd700 52%,#c8960c 65%,#7a5500 85%,#3d2b00 100%)'
    : 'linear-gradient(135deg,#1c1c1c 0%,#2e2e2e 20%,#505050 40%,#666 50%,#505050 60%,#2e2e2e 80%,#1c1c1c 100%)';
  const outerBorder = isGold ? '2.5px solid #ffd700' : '2.5px solid #888';

  const hp = Math.min(Math.max(totalCommits, 1), 999);
  const firstName = esc((user.name || user.login).split(' ')[0].slice(0, 12));
  const cityLabel = esc(user.location ? user.location.split(',')[0].slice(0, 15) : 'Internet');
  const cardNum = esc(cardNumber || '001/999');
  const cardNumShort = esc((cardNumber || '001/999').split('/')[0]);

  const topRepos = [...repos].filter(r => !r.fork).sort((a,b) => b.stargazers_count - a.stargazers_count).slice(0,2);
  const move1 = topRepos[0]
    ? { name: esc(topRepos[0].name.slice(0,18)), dmg: topRepos[0].stargazers_count||40, type:'[AI]', desc: esc((topRepos[0].description||'ship it').slice(0,40)) }
    : { name:'git commit', dmg:40, type:'[GH]', desc:'daily discipline' };
  const move2 = topRepos[1]
    ? { name: esc(topRepos[1].name.slice(0,18)), dmg: topRepos[1].stargazers_count||20, type:'[GH]', desc: esc((topRepos[1].description||'build in public').slice(0,40)) }
    : { name:'build in public', dmg:Math.max(streak*2,20), type:'[𝕏]', desc:'every day counts' };

  const reposCount = repos.filter(r=>!r.fork).length;
  const totalStars = repos.reduce((a,r)=>a+r.stargazers_count,0);

  const bioRaw = user.bio || 'shipping code every day, one commit at a time';
  const bio = esc(bioRaw.length <= 80 ? bioRaw : (()=>{const cut=bioRaw.slice(0,80);const ls=cut.lastIndexOf(' ');return (ls>50?cut.slice(0,ls):cut)+'…';})());

  const FONT = `font-family:'JetBrains Mono','Courier New',monospace;`;
  const BOX  = `box-sizing:border-box;`;

  const moveRow = (m: {name:string;dmg:number;type:string;desc:string}) => `
    <div style="${BOX}${FONT}background:${accentDim};border:1px solid ${accentColor}33;border-radius:4px;padding:8px 8px 10px 8px;margin-bottom:4px;display:flex;align-items:flex-start;gap:6px;width:100%;">
      <span style="${BOX}${FONT}font-size:8px;color:${accentColor};background:rgba(0,0,0,0.35);padding:3px 5px;border-radius:2px;flex-shrink:0;white-space:nowrap;line-height:1;margin-top:3px;">${m.type}</span>
      <div style="flex:1;min-width:0;padding-bottom:2px;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;padding-bottom:3px;">
          <span style="${FONT}color:#fff;font-size:9px;font-weight:bold;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1;">${m.name}</span>
          <span style="${FONT}color:${accentColor};font-size:10px;font-weight:bold;flex-shrink:0;white-space:nowrap;">${m.dmg}</span>
        </div>
        <div style="${FONT}color:rgba(255,255,255,0.5);font-size:7.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-bottom:2px;">${m.desc}</div>
      </div>
    </div>`;

  const statCell = (label:string, val:string) => `
    <div style="${BOX}background:rgba(0,0,0,0.3);border:1px solid ${accentColor}22;border-radius:3px;padding:3px 6px;display:flex;justify-content:space-between;align-items:center;">
      <span style="${FONT}color:rgba(255,255,255,0.4);font-size:7px;">${label}</span>
      <span style="${FONT}color:${accentColor};font-size:9px;font-weight:bold;">${val}</span>
    </div>`;

  const avatarContent = user.avatar_url
    ? `<img src="${esc(user.avatar_url)}" crossorigin="anonymous" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;" />`
    : `<span style="${FONT}font-size:20px;font-weight:bold;color:${accentColor};">${firstName.slice(0,2).toUpperCase()}</span>`;

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
${fontFaceCSS}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
body{margin:0;padding:20px;background:transparent;width:300px;height:auto;overflow:visible;}
</style></head><body>
<div style="${BOX}width:260px;border-radius:14px;position:relative;overflow:hidden;background:${outerBg};border:${outerBorder};font-family:'JetBrains Mono','Courier New',monospace;">
  <div style="${BOX}padding:10px;position:relative;width:100%;">

    <!-- TOP BAR -->
    <div style="${BOX}display:flex;align-items:center;gap:5px;margin-bottom:8px;width:100%;padding:4px 0;">
      <span style="${BOX}${FONT}background:${accentDim};border:1px solid ${accentColor};color:${accentColor};font-size:7px;padding:3px 5px;border-radius:3px;font-weight:bold;flex-shrink:0;white-space:nowrap;line-height:1.5;">BUILDER</span>
      <span style="${BOX}${FONT}color:#fff;font-size:11px;font-weight:bold;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.8;display:block;">${firstName}</span>
      <span style="${BOX}${FONT}color:${accentColor};font-size:7px;font-weight:bold;background:rgba(0,0,0,0.45);padding:3px 5px;border-radius:3px;flex-shrink:0;white-space:nowrap;line-height:1.5;">${isGold?'✦ GOLD 1/1':'◆ SILVER'}</span>
      <span style="${FONT}color:${accentColor};font-size:7px;opacity:0.7;flex-shrink:0;line-height:1.8;">HP</span>
      <span style="${FONT}color:${accentColor};font-size:13px;font-weight:bold;flex-shrink:0;line-height:1.8;">${hp}</span>
    </div>

    <!-- IMAGE FRAME -->
    <div style="${BOX}background:${innerBg};border:2px solid ${accentColor};border-radius:6px;margin-bottom:7px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:5px;min-height:110px;justify-content:center;">
      <div style="width:68px;height:68px;border-radius:50%;border:2px solid ${accentColor};overflow:hidden;background:${isGold?'#3d2b00':'#181818'};display:flex;align-items:center;justify-content:center;flex-shrink:0;">
        ${avatarContent}
      </div>
      <div style="${FONT}color:${accentColor};font-size:8px;opacity:0.7;text-align:center;">NO.${cardNumShort} · Indie Hacker · ${cityLabel}</div>
    </div>

    <!-- MOVES -->
    ${moveRow(move1)}
    ${moveRow(move2)}

    <!-- WEAKNESS ROW -->
    <div style="${BOX}${FONT}background:${accentDim};border:1px solid ${accentColor}22;border-radius:4px;padding:4px 7px;margin-bottom:6px;display:flex;justify-content:space-between;font-size:7px;width:100%;">
      <span style="color:rgba(255,255,255,0.5);">weakness: <span style="color:#ff6b6b;">[BUG]×2</span></span>
      <span style="color:rgba(255,255,255,0.5);">resist: <span style="color:#6bff9e;">[MEETING]-30</span></span>
      <span style="color:rgba(255,255,255,0.5);">retreat: <span style="color:${accentColor};">${isGold?'0◆':'1◆'}</span></span>
    </div>

    <!-- STATS GRID -->
    <div style="${BOX}display:grid;grid-template-columns:1fr 1fr;gap:3px;margin-bottom:6px;width:100%;">
      ${statCell('COMMITS', totalCommits.toLocaleString())}
      ${statCell('REPOS', String(reposCount))}
      ${statCell('STREAK', streak+'d')}
      ${statCell('STARS', totalStars.toLocaleString())}
    </div>

    <!-- BIO -->
    <div style="${BOX}${FONT}color:rgba(255,255,255,0.4);font-size:7px;font-style:italic;text-align:center;padding:3px 2px;border-top:1px solid ${accentColor}22;border-bottom:1px solid ${accentColor}22;margin-bottom:5px;width:100%;">"${bio}"</div>

    <!-- BADGES -->
    <div style="${BOX}display:flex;flex-wrap:wrap;gap:3px;justify-content:center;margin-bottom:6px;width:100%;">
      <span style="${FONT}font-size:6px;color:${accentColor};opacity:0.6;border:1px solid ${accentColor}33;padding:1px 3px;border-radius:2px;">#buildinpublic</span>
      <span style="${FONT}font-size:6px;color:${accentColor};opacity:0.6;border:1px solid ${accentColor}33;padding:1px 3px;border-radius:2px;">#100daysofcode</span>
      <span style="${FONT}font-size:6px;color:${accentColor};opacity:0.6;border:1px solid ${accentColor}33;padding:1px 3px;border-radius:2px;">#opensrc</span>
    </div>

    <!-- FOOTER -->
    <div style="${BOX}border-top:1px solid ${accentColor}33;padding-top:4px;display:flex;justify-content:space-between;align-items:center;width:100%;">
      <span style="${FONT}color:rgba(255,255,255,0.25);font-size:6px;">©2026 BuildLog · Illus. Runable AI</span>
      <span style="${FONT}color:${accentColor};font-size:6px;opacity:0.7;">${isGold?cardNum+' ✦':cardNum}</span>
    </div>

  </div>
</div>
</body></html>`;
}

// ── Font loader ───────────────────────────────────────────────────────────────
let cachedFontCSS: string | null = null;

export async function getEmbeddedFontCSS(): Promise<string> {
  if (cachedFontCSS) return cachedFontCSS;
  try {
    const cssRes = await fetch(
      'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&display=swap',
      { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' } }
    );
    let css = await cssRes.text();
    const urlMatches = [...css.matchAll(/url\((https:\/\/[^)]+\.woff2[^)]*)\)/g)];
    await Promise.all(urlMatches.map(async (m) => {
      try {
        const buf = await (await fetch(m[1])).arrayBuffer();
        const b64 = btoa(String.fromCharCode(...new Uint8Array(buf)));
        css = css.replace(m[1], `data:font/woff2;base64,${b64}`);
      } catch { /* skip */ }
    }));
    cachedFontCSS = css;
    return css;
  } catch { return ''; }
}

// ── Main capture function ─────────────────────────────────────────────────────
export async function captureCard(opts: {
  user: GitHubUser;
  repos: GitHubRepo[];
  totalCommits: number;
  streak: number;
  rarity: 'silver' | 'gold';
  cardNumber: string;
}): Promise<CaptureResult> {
  const html2canvas = (await import('html2canvas')).default;
  const fontFaceCSS = await getEmbeddedFontCSS();
  const html = buildCardHtml({ ...opts, fontFaceCSS });

  // Create an isolated iframe — zero CSS inheritance from the page
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;left:-9999px;top:-9999px;border:none;width:300px;height:800px;visibility:hidden;';
  document.body.appendChild(iframe);

  try {
    const iframeDoc = iframe.contentDocument!;
    iframeDoc.open();
    iframeDoc.write(html);
    iframeDoc.close();

    // Wait for images + fonts to load
    await new Promise<void>(resolve => {
      const imgs = iframeDoc.querySelectorAll('img');
      if (imgs.length === 0) { setTimeout(resolve, 200); return; }
      let loaded = 0;
      const done = () => { if (++loaded >= imgs.length) resolve(); };
      imgs.forEach(img => {
        if (img.complete) done();
        else { img.onload = done; img.onerror = done; }
      });
      setTimeout(resolve, 3000); // max wait
    });

    // Extra frame to ensure paint
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

    const cardEl = iframeDoc.body.firstElementChild as HTMLElement;

    const canvas = await html2canvas(cardEl, {
      backgroundColor: null,
      scale: 2,
      useCORS: true,
      allowTaint: false,
      logging: false,
      imageTimeout: 10000,
      removeContainer: false,
      x: 0,
      y: 0,
      scrollX: 0,
      scrollY: 0,
    });

    const dataUrl = canvas.toDataURL('image/png');
    const blob = await new Promise<Blob>((res, rej) => {
      canvas.toBlob(b => b ? res(b) : rej(new Error('toBlob failed')), 'image/png');
    });
    return { blob, dataUrl };
  } finally {
    document.body.removeChild(iframe);
  }
}

// Keep old captureElement for any other callers
export async function captureElement(el: HTMLElement): Promise<CaptureResult> {
  const html2canvas = (await import('html2canvas')).default;
  window.getSelection()?.removeAllRanges();
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  const prev = { transform: el.style.transform, animation: el.style.animation };
  el.style.transform = 'none';
  el.style.animation = 'none';
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  try {
    const canvas = await html2canvas(el, { backgroundColor: null, scale: 2, useCORS: true, logging: false });
    const dataUrl = canvas.toDataURL('image/png');
    const blob = await new Promise<Blob>((res,rej) => canvas.toBlob(b=>b?res(b):rej(new Error('failed')),'image/png'));
    return { blob, dataUrl };
  } finally {
    el.style.transform = prev.transform;
    el.style.animation = prev.animation;
  }
}

export async function copyImageToClipboard(blob: Blob): Promise<void> {
  if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); return; }
    catch (e: any) { if (!e?.message?.includes('permission')) throw e; }
  }
  throw new Error('Clipboard write blocked — use ↓ download instead and paste manually');
}

export function downloadPng(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 100);
}

export async function uploadForShare(dataUrl: string): Promise<string | null> {
  try {
    const res = await fetch('/api/upload-image', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({base64:dataUrl}) });
    if (!res.ok) return null;
    const data = await res.json() as { url?: string };
    return data.url || null;
  } catch { return null; }
}
