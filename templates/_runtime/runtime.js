// Shared playable shell: stage scaling, loop, input, tutorial hand, effects, end card + CTA.
// Games draw on a 360x640 stage that is scaled and centered to fit any screen.
// game.js defines window.Game = { init, update(dt), draw(ctx), down(x,y), move(x,y), up(x,y), hint() }.
(function () {
  const S = window.SPEC, c = document.getElementById('c'), g = c.getContext('2d');
  const P = window.Playable ?? { cta() { window.open(S.storeUrl); }, gameEnd() {}, onReady(f) { addEventListener('load', f); } };
  const R = window.R = { w: 360, h: 640, left: 0, top: 0, right: 360, bottom: 640, scale: 1, ctx: g, spec: S, actions: 0, t: 0, ended: false, won: false, tutorial: true };
  let dpr = 1, ox = 0, oy = 0, endedAt = 0, shake = 0, parts = [], audio;

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    c.width = innerWidth * dpr; c.height = innerHeight * dpr;
    R.scale = Math.min(innerWidth / R.w, innerHeight / R.h);
    ox = (innerWidth - R.w * R.scale) / 2; oy = (innerHeight - R.h * R.scale) / 2;
    R.left = -ox / R.scale; R.top = -oy / R.scale; R.right = R.w - R.left; R.bottom = R.h - R.top;
  }
  addEventListener('resize', resize); resize();
  R.toScreen = (x, y) => [ox + x * R.scale, oy + y * R.scale];
  const toStage = (e) => [(e.clientX - ox) / R.scale, (e.clientY - oy) / R.scale];

  R.action = () => { R.tutorial = false; if (++R.actions >= S.winAfterActions) R.end(true); };
  R.end = (won = false) => {
    if (R.ended) return;
    R.ended = true; R.won = won; endedAt = R.t;
    R.sfx(won ? 'win' : 'miss');
    if (won) for (let i = 0; i < 5; i++) R.burst(60 + i * 60, 180, `hsl(${i * 70} 90% 60%)`, 14);
    P.gameEnd();
  };

  // --- drawing helpers ---
  const shade = R.shade = (hex, k) => {
    const n = parseInt(hex.slice(1), 16);
    return '#' + [16, 8, 0].map((s) => {
      const v = (n >> s) & 255;
      return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0');
    }).join('');
  };
  R.text = (s, x, y, size, color = S.palette.text) => {
    g.font = `900 ${size}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = color; g.fillText(s, x, y);
  };
  R.fitText = (s, x, y, size, max, color) => {
    g.font = `900 ${size}px system-ui, sans-serif`;
    R.text(s, x, y, Math.min(size, size * max / g.measureText(s).width), color);
  };
  R.box = (x, y, w, h, r, color, depth = 5) => {
    g.fillStyle = shade(color, -0.35); g.beginPath(); g.roundRect(x, y + depth, w, h, r); g.fill();
    g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
    g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.roundRect(x + 4, y + 3, w - 8, Math.min(9, Math.max(3, h * 0.16)), r / 2); g.fill();
  };
  R.ball = (x, y, r, color) => {
    const f = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    f.addColorStop(0, shade(color, 0.6)); f.addColorStop(0.45, color); f.addColorStop(1, shade(color, -0.3));
    g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  };
  R.star = (x, y, r, color, rot = 0) => {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = rot - Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * 0.5 : r;
      g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
    }
    g.closePath(); g.lineJoin = 'round'; g.lineWidth = r * 0.22; g.strokeStyle = g.fillStyle = color; g.stroke(); g.fill();
  };
  // Image centered on x, y at the given width. Load it with a literal path: img.src = 'art/x.webp'.
  R.sprite = (img, x, y, w) => { const h = w * img.height / img.width; g.drawImage(img, x - w / 2, y - h / 2, w, h); };
  // Image over the whole visible screen, its bottom edge at y.
  R.cover = (img, y = R.bottom) => {
    const w = R.right - R.left, k = Math.max(w / img.width, (y - R.top) / img.height) * 1.03;
    g.drawImage(img, 180 - img.width * k / 2, y + 9 - img.height * k, img.width * k, img.height * k);
  };
  R.hand = (x, y, pressed = Math.sin(R.t * 6) > 0) => {
    g.save(); g.translate(x, y); g.scale(pressed ? 0.92 : 1.05, pressed ? 0.92 : 1.05); g.rotate(-0.25);
    if (pressed) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.stroke(); }
    g.fillStyle = '#fff'; g.strokeStyle = '#2b2b3a'; g.lineWidth = 2.5; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-7, 6); g.arc(0, 4, 7, Math.PI, 0); g.lineTo(7, 26);
    g.quadraticCurveTo(30, 26, 30, 40); g.lineTo(26, 62); g.lineTo(-6, 62); g.quadraticCurveTo(-24, 46, -20, 36); g.quadraticCurveTo(-14, 32, -7, 42);
    g.closePath(); g.fill(); g.stroke(); g.restore();
  };

  // --- juice ---
  R.burst = (x, y, color, n = 12) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 7, v = 60 + Math.random() * 180;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, r: 3 + Math.random() * 4, life: 1, color });
    }
  };
  R.shake = (k = 6) => { shake = k; };
  const NOTES = { pick: [520], good: [660, 880], miss: [180], win: [523, 659, 784, 1047] };
  R.sfx = (name) => {
    if (!audio || S.mute) return;
    NOTES[name].forEach((f, i) => {
      const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime + i * 0.09;
      o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(0.15, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(v).connect(audio.destination); o.start(t); o.stop(t + 0.2);
    });
  };

  // The current tutorial/auto-play move: { type:'tap', x, y } or { type:'drag', path:[[x,y],...] }.
  R.hint = () => (R.ended ? null : Game.hint?.() ?? null);
  // Contract read by `playable-forge test`, in screen pixels. Any game may define it to be auto-played.
  window.PlayableTest = {
    ended: () => R.ended,
    progress: () => R.actions / S.winAfterActions,
    hint: () => { const h = started ? R.hint() : null; return h && (h.type === 'tap' ? tapAt(h) : { type: 'drag', path: h.path.map((p) => R.toScreen(...p)) }); },
    cta: () => { const b = R.ctaRect(); return R.toScreen(b.x + b.w / 2, b.y + b.h / 2); },
  };
  const tapAt = (h) => { const [x, y] = R.toScreen(h.x, h.y); return { type: 'tap', x, y }; };
  function drawHint() {
    const h = R.hint();
    if (!h) return;
    if (h.type === 'tap') return R.hand(h.x, h.y);
    const k = Math.min(1, (R.t % 1.6) / 1.1) * (h.path.length - 1), i = Math.min(h.path.length - 2, Math.floor(k)), f = k - i;
    const [a, b] = [h.path[i], h.path[i + 1]];
    R.hand(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, true);
  }

  // --- end card ---
  R.ctaRect = () => ({ x: 60, y: 390, w: 240, h: 68 });
  function endCard() {
    const k = Math.min(1, (R.t - endedAt) / 0.35), pop = 1 + 0.25 * Math.sin(k * Math.PI);
    g.globalAlpha = (S.endCard.overlay ? 0.6 : 0.78) * k; g.fillStyle = S.endCard.overlay ?? '#080818'; g.fillRect(R.left, R.top, R.right - R.left, R.bottom - R.top); g.globalAlpha = 1;
    g.save(); g.translate(180, 215); g.scale(k * pop, k * pop);
    [-1, 0, 1].forEach((i) => R.star(i * 70, i ? 8 : -12, i ? 26 : 36, R.won ? '#ffc93c' : '#56607a', i * 0.2));
    R.fitText(R.won ? S.endCard.title : S.endCard.lose ?? S.endCard.title, 0, 90, 38, 320, '#ffffff'); g.restore();
    const b = R.ctaRect(), s = k * (1 + 0.05 * Math.sin(R.t * 5));
    g.save(); g.translate(b.x + b.w / 2, b.y + b.h / 2); g.scale(s, s);
    R.box(-b.w / 2, -b.h / 2, b.w, b.h, 34, S.palette.primary, 7);
    R.fitText(S.endCard.cta, 0, 2, 30, b.w - 40, S.palette.onPrimary ?? '#1b1b2a'); g.restore();
  }

  // --- input ---
  let held = false;
  c.addEventListener('pointerdown', (e) => {
    audio ??= new (window.AudioContext ?? window.webkitAudioContext)();
    if (R.ended) return;
    held = true;
    const [x, y] = toStage(e);
    Game.tap?.(x, y); Game.down?.(x, y);
  });
  addEventListener('pointermove', (e) => { if (held && !R.ended) Game.move?.(...toStage(e)); });
  const release = (e) => { if (held && !R.ended) Game.up?.(...toStage(e)); held = false; };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  // The delay stops the last gameplay tap from opening the store: networks reject accidental redirects.
  c.addEventListener('click', () => { if (R.ended && R.t - endedAt > 0.5) P.cta(); });

  let last = 0, started = false;
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now; R.t += dt;
    if (!R.ended && R.t > S.maxSeconds) R.end(false);
    if (!R.ended) Game.update(dt);
    shake = Math.max(0, shake - dt * 30);
    const j = () => (Math.random() - 0.5) * shake, k = dpr * R.scale;
    g.setTransform(k, 0, 0, k, (ox + j()) * dpr, (oy + j()) * dpr);
    const bg = g.createLinearGradient(0, R.top, 0, R.bottom);
    bg.addColorStop(0, shade(S.palette.bg, 0.18)); bg.addColorStop(1, shade(S.palette.bg, -0.25));
    g.fillStyle = bg; g.fillRect(R.left - 9, R.top - 9, R.right - R.left + 18, R.bottom - R.top + 18);
    Game.draw(g);
    if (!R.ended) {
      R.box(14, 8, 332, 66, 24, S.palette.hud ?? S.palette.bg);
      R.fitText(R.tutorial ? S.tutorial : S.title, 180, 34, 26, 300);
      const n = S.winAfterActions, w = Math.min(26, 260 / n);
      for (let i = 0; i < n; i++) {
        g.fillStyle = i < R.actions ? S.palette.primary : 'rgba(255,255,255,.35)';
        g.beginPath(); g.roundRect(180 - n * w / 2 + i * w + 2, 58, w - 4, 8, 4); g.fill();
      }
      if (R.tutorial) drawHint();
    } else endCard();
    parts = parts.filter((p) => (p.life -= dt * 1.4) > 0);
    for (const p of parts) {
      p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      g.globalAlpha = p.life; g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  // game.js loads after this file; MRAID may already be ready, so wait for the DOM before starting.
  const start = () => P.onReady(() => { if (started) return; started = true; Game.init(); requestAnimationFrame((n) => { last = n; frame(n); }); });
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', start) : start();
})();
