// Draw a wire from a plug on the left to the same color on the right. Edit WIRES: [color, left row, right row].
const WIRES = [['#ff595e', 0, 2], ['#ffca3a', 1, 0], ['#4cc9f0', 2, 3], ['#c77dff', 3, 1]];
const LX = 62, RX = 298, rowY = (r) => 170 + r * 105;

window.Game = {
  wires: [], held: null, x: 0, y: 0,
  init() { this.wires = WIRES.map(([color, l, r]) => ({ color, a: [LX, rowY(l)], b: [RX, rowY(r)], on: 0, done: false })); },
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
    g.strokeStyle = R.shade(color, -0.45); g.lineWidth = 20; path();
    g.strokeStyle = color; g.lineWidth = 14; path();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4; path();
  },
  draw(g) {
    R.box(20, 100, 320, 460, 26, '#39476b', 8);
    g.fillStyle = '#1b2338'; g.beginPath(); g.roundRect(104, 118, 152, 424, 18); g.fill();
    for (const w of this.wires) if (w.done) {
      this.wire(g, w.a, w.b, w.color);
      const k = (w.on * 0.9) % 1, m = 1 - k, mid = (w.a[0] + w.b[0]) / 2;
      const bez = (p0, p1, p2, p3) => m * m * m * p0 + 3 * m * m * k * p1 + 3 * m * k * k * p2 + k * k * k * p3;
      g.fillStyle = '#fff'; g.beginPath(); g.arc(bez(w.a[0], mid, mid, w.b[0]), bez(w.a[1], w.a[1], w.b[1], w.b[1]), 5, 0, 7); g.fill();
    }
    if (this.held) this.wire(g, this.held.from, [this.x, this.y], this.held.w.color);
    for (const w of this.wires) for (const [x, y] of [w.a, w.b]) {
      R.box(x - 30, y - 30, 60, 60, 16, '#5b6b94', 4); R.ball(x, y, 18, w.color);
      if (w.done) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 21, 0, 7); g.stroke(); }
    }
  },
};
