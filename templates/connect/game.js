// Draw a wire from a plug on the left to the same color on the right. Edit WIRES: [color, left row, right row, bulb].
const load = (src) => Object.assign(new Image(), { src });
const BG = load('art/bg.webp');
const WIRES = [['#ff595e', 0, 2, load('art/red.webp')], ['#ffc928', 1, 0, load('art/yellow.webp')], ['#38b6ff', 2, 3, load('art/blue.webp')], ['#a45cff', 3, 1, load('art/purple.webp')]];
const LX = 62, RX = 298, rowY = (r) => 170 + r * 105;

window.Game = {
  wires: [], held: null, x: 0, y: 0,
  init() { this.wires = WIRES.map(([color, l, r, bulb]) => ({ color, bulb, a: [LX, rowY(l)], b: [RX, rowY(r)], on: 0, done: false })); },
  down(x, y) {
    for (const w of this.wires) for (const [from, to] of [[w.a, w.b], [w.b, w.a]]) {
      if (!w.done && Math.hypot(from[0] - x, from[1] - y) < 46) { this.held = { w, from, to }; this.x = x; this.y = y; R.sfx('pick'); return; }
    }
  },
  move(x, y) { this.x = x; this.y = y; },
  up(x, y) {
    const h = this.held;
    if (!h) return;
    this.held = null;
    if (Math.hypot(h.to[0] - x, h.to[1] - y) > 50) return R.sfx('miss');
    h.w.done = true; R.burst(...h.to, h.w.color, 16); R.sfx('good'); R.action();
  },
  update(dt) { for (const w of this.wires) if (w.done) w.on += dt; },
  hint() { const w = this.wires.find((q) => !q.done); return { type: 'drag', path: [w.a, [180, (w.a[1] + w.b[1]) / 2], w.b] }; },
  wire(g, [x1, y1], [x2, y2], color) {
    const path = () => { g.beginPath(); g.moveTo(x1, y1); g.bezierCurveTo((x1 + x2) / 2, y1, (x1 + x2) / 2, y2, x2, y2); g.stroke(); };
    g.lineCap = 'round';
    g.strokeStyle = R.shade(color, -0.25); g.lineWidth = 20; path();
    g.strokeStyle = color; g.lineWidth = 14; path();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4; path();
  },
  draw(g) {
    R.cover(BG);
    R.box(16, 100, 328, 460, 30, '#fffaf0', 8);
    g.fillStyle = '#e3f1ff'; g.beginPath(); g.roundRect(104, 118, 152, 424, 18); g.fill();
    for (const w of this.wires) if (w.done) {
      this.wire(g, w.a, w.b, w.color);
      const k = (w.on * 0.9) % 1, m = 1 - k, mid = (w.a[0] + w.b[0]) / 2;
      const bez = (p0, p1, p2, p3) => m * m * m * p0 + 3 * m * m * k * p1 + 3 * m * k * k * p2 + k * k * k * p3;
      g.fillStyle = '#fff'; g.beginPath(); g.arc(bez(w.a[0], mid, mid, w.b[0]), bez(w.a[1], w.a[1], w.b[1], w.b[1]), 5, 0, 7); g.fill();
    }
    if (this.held) this.wire(g, this.held.from, [this.x, this.y], this.held.w.color);
    for (const w of this.wires) {
      const [x, y] = w.a, [bx, by] = w.b;
      R.box(x - 30, y - 30, 60, 60, 18, '#c9dcf5', 5); R.ball(x, y, 19, w.color);
      R.box(bx - 34, by - 42, 68, 84, 20, w.done ? '#fff1b8' : '#dbe6f3', 5);
      if (w.done) { g.fillStyle = `rgba(255,220,80,${0.35 + 0.15 * Math.sin(R.t * 6)})`; g.beginPath(); g.arc(bx, by - 6, 36, 0, 7); g.fill(); }
      g.globalAlpha = w.done ? 1 : 0.7; R.sprite(w.bulb, bx, by, w.done ? 50 : 46); g.globalAlpha = 1;
    }
  },
};
