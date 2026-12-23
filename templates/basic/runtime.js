// Shared playable shell: canvas sizing, loop, input, tutorial hand, end card + CTA.
// The game only fills in window.Game = { init, update, draw, tap } in game.js.
(function () {
  const S = window.SPEC, c = document.getElementById('c'), g = c.getContext('2d');
  const P = window.Playable ?? { cta() { window.open(S.storeUrl); }, gameEnd() {}, onReady(f) { addEventListener('load', f); } };
  const R = window.R = { w: 0, h: 0, ctx: g, spec: S, actions: 0, t: 0, ended: false, tutorial: true };
  function resize() {
    const d = devicePixelRatio || 1;
    c.width = innerWidth * d; c.height = innerHeight * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    R.w = innerWidth; R.h = innerHeight;
  }
  addEventListener('resize', resize); resize();

  R.action = () => { R.tutorial = false; if (++R.actions >= S.winAfterActions) R.end(); };
  R.end = () => { if (R.ended) return; R.ended = true; P.gameEnd(); };
  R.hand = (x, y) => {
    const k = 1 + 0.15 * Math.sin(R.t * 6);
    g.save(); g.translate(x, y); g.scale(k, k);
    g.font = '48px sans-serif'; g.textAlign = 'center'; g.fillText('👆', 10, 40); g.restore();
  };
  R.text = (s, x, y, size, color = S.palette.text) => {
    g.font = `bold ${size}px sans-serif`; g.textAlign = 'center'; g.fillStyle = color; g.fillText(s, x, y);
  };

  function cta() {
    const bw = Math.min(R.w * 0.6, 280), bh = 64;
    return { x: (R.w - bw) / 2, y: R.h * 0.62, w: bw, h: bh };
  }
  function endCard() {
    g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(0, 0, R.w, R.h);
    R.text(S.endCard.title, R.w / 2, R.h * 0.4, 36);
    const b = cta(), k = 1 + 0.05 * Math.sin(R.t * 5);
    g.save(); g.translate(R.w / 2, b.y + b.h / 2); g.scale(k, k);
    g.fillStyle = S.palette.primary; g.beginPath(); g.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, 32); g.fill();
    g.restore();
    R.text(S.endCard.cta, R.w / 2, b.y + b.h / 2 + 10, 28, '#000');
  }

  c.addEventListener('pointerdown', (e) => {
    if (R.ended) return P.cta();
    Game.tap(e.clientX, e.clientY);
  });

  let last = 0, started = false;
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now; R.t += dt;
    if (!R.ended && R.t > S.maxSeconds) R.end();
    if (!R.ended) Game.update(dt);
    g.fillStyle = S.palette.bg; g.fillRect(0, 0, R.w, R.h);
    Game.draw(g);
    if (R.ended) endCard();
    requestAnimationFrame(frame);
  }
  // game.js loads after this file; MRAID may already be ready, so wait for the DOM before starting.
  const start = () => P.onReady(() => { if (started) return; started = true; Game.init(); requestAnimationFrame((n) => { last = n; frame(n); }); });
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', start) : start();
})();
