/* ── site config ─────────────────────────────────────────────
   Fill in CONTRACT_ADDRESS (and X_URL / TELEGRAM_URL) when ready.
   Everything else below is built from it. While CONTRACT_ADDRESS is
   empty the site shows "Coming soon" / "Launching soon" states.      */
const TOKEN_NAME = 'Super Cat';
const TICKER = '$SC';
const CHAIN = 'Robinhood Chain';          // Ethereum L2, chain ID 4663 (0x1237)
const CONTRACT_ADDRESS = '';              // <- paste the Robinhood Chain CA here (0x...)
const X_URL = '';                         // e.g. 'https://x.com/yourhandle'  (empty = button hidden)
const TELEGRAM_URL = '';                  // e.g. 'https://t.me/yourgroup'    (empty = button hidden)

const BUY_URL      = CONTRACT_ADDRESS ? 'https://app.uniswap.org/swap?chain=robinhood&inputCurrency=NATIVE&outputCurrency=' + CONTRACT_ADDRESS : '';
const CHART_URL    = CONTRACT_ADDRESS ? 'https://dexscreener.com/robinhood/' + CONTRACT_ADDRESS : '';
const EXPLORER_URL = CONTRACT_ADDRESS ? 'https://robinhoodchain.blockscout.com/token/' + CONTRACT_ADDRESS : '';
const STATS_API    = CONTRACT_ADDRESS ? 'https://api.dexscreener.com/tokens/v1/robinhood/' + CONTRACT_ADDRESS : '';

// Robinhood Chain network params (wallet_addEthereumChain)
const RH_CHAIN = {
  chainId: '0x1237', chainName: 'Robinhood Chain',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: ['https://rpc.mainnet.chain.robinhood.com'],
  blockExplorerUrls: ['https://robinhoodchain.blockscout.com']
};

const TAPE_A = ['Supercomputer energy', TICKER, 'Cape on', 'Robinhood Chain', 'Launch sequence armed', TICKER, 'Super Cat'];
const TAPE_B = ['Meme token \u00b7 not financial advice', 'Verify the CA', TICKER + ' \u00b7 ' + CHAIN, 'Cat in a cape', 'Always DYOR'];

/* ── helpers ─────────────────────────────────────────────── */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isStatic = new URLSearchParams(location.search).has('static');
if (isStatic) document.documentElement.classList.add('static');
const calm = reduce || isStatic;

/* ── config -> DOM ───────────────────────────────────────── */
function setLink(a, url, soonText) {
  const lbl = $('.lbl', a);
  if (url) {
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
    a.classList.remove('is-soon'); a.removeAttribute('aria-disabled'); a.hidden = false;
  } else if (soonText) {
    a.removeAttribute('href'); a.removeAttribute('target');
    a.classList.add('is-soon'); a.setAttribute('aria-disabled', 'true'); a.hidden = false;
    if (lbl) lbl.textContent = soonText;
  } else a.hidden = true;
}
function applyConfig() {
  const hasCA = !!CONTRACT_ADDRESS;
  $$('[data-token]').forEach((e) => (e.textContent = TOKEN_NAME));
  $$('[data-ticker]').forEach((e) => (e.textContent = TICKER));
  $$('[data-chain]').forEach((e) => (e.textContent = CHAIN));

  const short = hasCA ? CONTRACT_ADDRESS.slice(0, 6) + '\u2026' + CONTRACT_ADDRESS.slice(-4) : 'Coming soon';
  $$('[data-ca]').forEach((e) => (e.textContent = hasCA ? CONTRACT_ADDRESS : 'Coming soon'));
  $$('[data-ca-short]').forEach((e) => (e.textContent = short));
  $$('[data-ca-state]').forEach((e) => (e.textContent = hasCA ? 'deployed' : 'pending'));
  $$('[data-ca-tag]').forEach((e) => { e.textContent = hasCA ? 'Set' : 'TBA'; e.classList.toggle('ok', hasCA); });
  $$('.ca-box').forEach((b) => b.classList.toggle('is-empty', !hasCA));
  $$('[data-copy]').forEach((b) => (b.disabled = !hasCA));

  $$('[data-buy]').forEach((a) => setLink(a, BUY_URL, a.dataset.soonText || 'Launching soon'));
  $$('[data-chart]').forEach((a) => setLink(a, CHART_URL, a.dataset.soonText || 'Launching soon'));
  $$('[data-explorer]').forEach((a) => setLink(a, EXPLORER_URL, ''));
  $$('[data-x]').forEach((a) => setLink(a, X_URL, ''));
  $$('[data-tg]').forEach((a) => setLink(a, TELEGRAM_URL, ''));
  if (X_URL || TELEGRAM_URL) {
    const l = $('[data-social-lead]');
    if (l) l.textContent = 'Follow along for memes, updates and launch news. The contract address at the top of this page is always the only source of truth.';
  }
  $$('.is-soon').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));
}

/* ── copy CA ─────────────────────────────────────────────── */
let toastTimer;
function toast(msg) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1900);
}
function copyCA(btn) {
  if (!CONTRACT_ADDRESS) return;
  const done = () => {
    const label = $('.copy-label', btn);
    if (label) label.textContent = 'Copied!';
    toast('Contract address copied');
    setTimeout(() => { if (label) label.textContent = 'Copy'; }, 1800);
  };
  const fallback = () => {
    const t = document.createElement('textarea');
    t.value = CONTRACT_ADDRESS; t.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); done(); } catch (e) { /* ignore */ }
    t.remove();
  };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(CONTRACT_ADDRESS).then(done, fallback);
  else fallback();
}

/* ── ticker tapes ────────────────────────────────────────── */
function buildTape(el, items) {
  const html = items.map((t) => `<span class="tape-item">${t}</span><svg class="tape-dot" aria-hidden="true"><use href="#i-star"/></svg>`).join('');
  el.innerHTML = `<div class="tape-track">${html}${html}${html}${html}</div>`;
}

/* ── live stats (Dexscreener; "—" until a CA is set) ─────── */
const fmtUsd = (n) => {
  if (n == null || isNaN(n)) return '\u2014';
  if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
  return '$' + n.toFixed(0);
};
const STATS_REFRESH_MS = 30000;
let statsBusy = false, statsShown = false;
function countTo(el, value) {
  const text = fmtUsd(value);
  if (calm || statsShown || value == null) { el.textContent = text; return; }
  const t0 = performance.now(), D = 900;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3);
    el.textContent = k < 1 ? fmtUsd(value * e) : text;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function markUpdated() {
  const el = $('#stUpdated'); if (!el) return;
  el.textContent = 'Updated ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
function statsIdle() {
  const hasCA = !!CONTRACT_ADDRESS;
  $('#stState').textContent = hasCA ? 'Connecting\u2026' : 'Live after launch';
  $('#stNote').firstChild.textContent = hasCA
    ? 'Live numbers from Dexscreener, refreshed every 30 seconds. '
    : 'Live numbers appear here after launch. Pulled from Dexscreener, refreshed every 30 seconds. ';
}
async function loadStats() {
  if (!STATS_API || statsBusy) return;
  statsBusy = true;
  try {
    const r = await fetch(STATS_API + '?t=' + Date.now(), { cache: 'no-store' });
    const pairs = await r.json();
    if (!Array.isArray(pairs) || !pairs.length) { $('#stState').textContent = 'Waiting for first pool'; return; }
    pairs.sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0));
    const p = pairs[0];
    countTo($('#stMcap'), p.marketCap ?? p.fdv);
    countTo($('#stLiq'), p.liquidity?.usd);
    countTo($('#stVol'), p.volume?.h24);
    statsShown = true;
    $$('[data-live]').forEach((e) => e.classList.add('live'));
    const s = $('#stState'); s.textContent = 'Live'; s.classList.add('live');
    markUpdated();
  } catch (e) { /* keep last good numbers */ }
  finally { statsBusy = false; }
}
function startStatsRefresh() {
  statsIdle();
  if (!STATS_API) return;
  loadStats();
  setInterval(() => { if (!document.hidden) loadStats(); }, STATS_REFRESH_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadStats(); });
}

/* ── starfield ───────────────────────────────────────────── */
function starfield() {
  const c = $('#stars'); if (!c) return;
  const ctx = c.getContext('2d');
  let W, H, DPR, stars = [], mx = 0, my = 0, raf;
  const make = () => {
    const n = Math.round(Math.min(220, (W * H) / 9000));
    stars = Array.from({ length: n }, () => {
      const z = Math.random();
      return { x: Math.random() * W, y: Math.random() * H, z, r: 0.4 + z * 1.4, a: 0.25 + z * 0.65, tw: Math.random() * 6.28, sp: 0.04 + z * 0.16, lime: Math.random() < 0.08 };
    });
  };
  const resize = () => {
    DPR = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H = innerHeight;
    c.width = W * DPR; c.height = H * DPR; ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    make(); draw(0);
  };
  const draw = (t) => {
    ctx.clearRect(0, 0, W, H);
    for (const s of stars) {
      const tw = calm ? 1 : 0.6 + 0.4 * Math.sin(t / 900 + s.tw);
      const px = s.x + mx * s.z * 22, py = s.y + my * s.z * 22;
      ctx.globalAlpha = s.a * tw;
      ctx.fillStyle = s.lime ? '#c6ff3a' : '#cfe0ff';
      ctx.beginPath(); ctx.arc(px, py, s.r, 0, 6.2832); ctx.fill();
      if (!calm) { s.y -= s.sp; if (s.y < -4) { s.y = H + 4; s.x = Math.random() * W; } }
    }
    ctx.globalAlpha = 1;
  };
  const loop = (t) => { draw(t); raf = requestAnimationFrame(loop); };
  addEventListener('resize', resize); resize();
  if (!calm) {
    raf = requestAnimationFrame(loop);
    addEventListener('pointermove', (e) => { mx = e.clientX / W - 0.5; my = e.clientY / H - 0.5; }, { passive: true });
    document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(loop); });
  }
}

/* ── pointer effects: card spotlight + hero parallax ─────── */
function pointerFx() {
  $$('.spot').forEach((el) => el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    el.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true }));
  const art = $('#heroArt');
  if (art && !calm && matchMedia('(pointer:fine)').matches) {
    addEventListener('pointermove', (e) => {
      art.style.setProperty('--px', (e.clientX / innerWidth - 0.5).toFixed(3));
      art.style.setProperty('--py', (e.clientY / innerHeight - 0.5).toFixed(3));
    }, { passive: true });
  }
}

/* ── reveal on scroll ────────────────────────────────────── */
function reveal() {
  const els = $$('.reveal');
  if (calm || !('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
  const io = new IntersectionObserver((es) => es.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { threshold: 0.12 });
  els.forEach((e) => io.observe(e));
}

/* ── lightbox ────────────────────────────────────────────── */
function lightbox() {
  const lb = $('#lightbox'), img = $('img', lb), cap = $('.lb-cap', lb);
  $$('.g-item,.banner-link').forEach((a) => a.addEventListener('click', (ev) => {
    ev.preventDefault();
    img.src = a.dataset.full || a.getAttribute('href'); img.alt = a.dataset.cap || '';
    cap.textContent = a.dataset.cap || ''; lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false');
  }));
  const close = () => { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); };
  lb.addEventListener('click', close);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
}

/* ── mobile nav ──────────────────────────────────────────── */
function nav() {
  const b = $('#navBtn'), m = $('#navMenu');
  b.addEventListener('click', () => { const o = m.classList.toggle('open'); b.setAttribute('aria-expanded', o); });
  $$('a', m).forEach((a) => a.addEventListener('click', () => { m.classList.remove('open'); b.setAttribute('aria-expanded', false); }));
}

/* ── add Robinhood Chain to the wallet ───────────────────── */
function walletChain() {
  const b = $('#addChain'), msg = $('#chainMsg');
  if (!b) return;
  const say = (t) => { msg.textContent = t; toast(t); };
  b.addEventListener('click', async () => {
    const eth = window.ethereum;
    if (!eth) { say('No browser wallet found. Add the network manually: chain ID 4663.'); return; }
    try {
      await eth.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: RH_CHAIN.chainId }] });
      say('Switched to Robinhood Chain.');
    } catch (e) {
      if (e && (e.code === 4902 || e.code === -32603)) {
        try { await eth.request({ method: 'wallet_addEthereumChain', params: [RH_CHAIN] }); say('Robinhood Chain added.'); }
        catch (x) { say('Request cancelled.'); }
      } else say('Request cancelled.');
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  applyConfig();
  buildTape($('#tapeA'), TAPE_A); buildTape($('#tapeB'), TAPE_B);
  $$('[data-copy]').forEach((b) => b.addEventListener('click', () => copyCA(b)));
  $('#year').textContent = new Date().getFullYear();
  nav(); lightbox(); reveal(); pointerFx(); walletChain(); starfield(); startStatsRefresh();
});
