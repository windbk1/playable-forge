// sort template with the sprites cut from gameplay.mp4 (see crops.json).
const load = (src) => Object.assign(new Image(), { src });
const ART = { R: load('art/red.png'), Y: load('art/yellow.png'), V: load('art/purple.png'), B: load('art/blue.png') }, BG = load('art/bg.jpg');
const scene = (g, hud) => {
  const w = R.right - R.left, h = R.bottom - R.top, k = Math.max(w / BG.width, h / BG.height);
  g.drawImage(BG, R.left + (w - BG.width * k) / 2, R.bottom - BG.height * k, BG.width * k, BG.height * k);
  if (!R.ended) R.box(14, 8, 332, 66, 24, hud, 5);
};
const TUBES = ['RYVR', 'VRYV', 'YVRY', '', ''];
const COLOR = { R: '#ff5d5d', B: '#2fb5f0', V: '#9a5cf0', Y: '#ffc52e' };
const CAP = 4, R0 = 21, GAP = 64, X = (i) => 180 + (i - (TUBES.length - 1) / 2) * GAP, BASE = 470;
const ballY = (n) => BASE - 26 - n * (R0 * 2 + 1);
const run = (t) => { let n = 0; while (n < t.length && t[t.length - 1 - n] === t[t.length - 1]) n++; return n; };
const canPour = (a, b) => a.length > 0 && b.length < CAP && (!b.length || b[b.length - 1] === a[a.length - 1]);
const done = (t) => t.length === CAP && run(t) === CAP;
const pour = (tubes, i, j) => {
  const n = Math.min(run(tubes[i]), CAP - tubes[j].length), out = [...tubes];
  out[j] += tubes[i].slice(-n); out[i] = tubes[i].slice(0, -n);
  return out;
};

window.Game = {
  tubes: [], sel: -1, fly: [], plan: null,
  init() { this.tubes = [...TUBES]; },
  // Shortest solution by breadth-first search; the board is small enough to solve instantly.
  solve() {
    const seen = new Set([this.tubes.join()]), queue = [{ s: this.tubes, first: null }];
    for (const { s, first } of queue) {
      if (s.every((t) => !t || done(t))) return first;
      for (let i = 0; i < s.length; i++) for (let j = 0; j < s.length; j++) {
        if (i === j || done(s[i]) || !canPour(s[i], s[j])) continue;
        const next = pour(s, i, j), key = next.join();
        if (!seen.has(key)) { seen.add(key); queue.push({ s: next, first: first ?? [i, j] }); }
      }
    }
    return null;
  },
  tap(x, y) {
    const i = this.tubes.findIndex((_, k) => Math.abs(X(k) - x) < GAP / 2);
    if (i < 0 || y < 230 || y > 510) return;
    if (this.sel < 0) { if (this.tubes[i] && !done(this.tubes[i])) { this.sel = i; R.sfx('pick'); } return; }
    const a = this.sel; this.sel = -1;
    if (a === i) return;
    if (!canPour(this.tubes[a], this.tubes[i])) { R.sfx('miss'); return R.shake(4); }
    const next = pour(this.tubes, a, i), n = next[i].length - this.tubes[i].length;
    for (let k = 0; k < n; k++) this.fly.push({ tube: i, slot: this.tubes[i].length + k, x0: X(a), y0: ballY(this.tubes[a].length - 1 - k) - 30, t: -k * 0.12 });
    this.tubes = next; this.plan = null; R.sfx('good'); R.tutorial = false;
    if (done(next[i])) { R.burst(X(i), 330, COLOR[next[i][0]], 20); R.action(); }
    else if (!this.solve()) this.init();
  },
  update(dt) { for (const f of this.fly) f.t += dt * 4; this.fly = this.fly.filter((f) => f.t < 1); },
  hint() {
    this.plan ??= this.solve();
    if (!this.plan) return null;
    const i = this.sel < 0 ? this.plan[0] : this.sel === this.plan[0] ? this.plan[1] : this.sel;
    return { type: 'tap', x: X(i), y: 400 };
  },
  draw(g) {
    scene(g, '#1487c9');
    for (let i = 0; i < 14; i++) { const x = (i * 97) % 360, y = 640 - ((R.t * (18 + i * 3) + i * 71) % 560); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 3 + i % 4 * 2, 0, 7); g.stroke(); }
    this.tubes.forEach((t, i) => {
      const x = X(i);
      g.fillStyle = '#f1fcff'; g.strokeStyle = done(t) ? R.spec.palette.primary : '#86d9f0'; g.lineWidth = 4;
      g.beginPath(); g.roundRect(x - 27, 270, 54, BASE - 270, [8, 8, 27, 27]); g.fill(); g.stroke();
      [...t].forEach((c, n) => {
        const f = this.fly.find((q) => q.tube === i && q.slot === n), lift = i === this.sel && n >= t.length - run(t) ? 34 : 0;
        let bx = x, by = ballY(n) - lift;
        if (f) { const k = Math.max(0, f.t); bx = f.x0 + (x - f.x0) * k; by = f.y0 + (by - f.y0) * k - Math.sin(k * Math.PI) * 110; }
        const im = ART[c]; g.drawImage(im, bx - 23, by - 23 * im.height / im.width, 46, 46 * im.height / im.width);
      });
    });
  },
};
