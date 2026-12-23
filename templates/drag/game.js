// Drag each piece onto its matching slot. Edit PIECES to change shapes, colors and slot positions.
const PIECES = [
  { shape: 'circle', color: '#ff595e', slot: [100, 170] },
  { shape: 'square', color: '#ffca3a', slot: [260, 170] },
  { shape: 'star', color: '#8ac926', slot: [180, 260] },
  { shape: 'triangle', color: '#1fb6ff', slot: [100, 350] },
  { shape: 'hex', color: '#ff7bd5', slot: [260, 350] },
];
const SIDES = { triangle: 3, square: 4, hex: 6, circle: 40 };

window.Game = {
  pieces: [], held: null,
  init() {
    const order = [2, 0, 4, 1, 3];
    this.pieces = PIECES.map((p, i) => {
      const n = order.indexOf(i), home = n < 3 ? [70 + n * 110, 480] : [125 + (n - 3) * 110, 570];
      return { ...p, home, x: home[0], y: home[1], done: false };
    });
  },
  down(x, y) {
    this.held = this.pieces.find((p) => !p.done && Math.hypot(p.x - x, p.y - y) < 48) ?? null;
    if (this.held) R.sfx('pick');
  },
  move(x, y) { if (this.held) { this.held.x = x; this.held.y = y; } },
  up() {
    const p = this.held;
    if (!p) return;
    this.held = null;
    if (Math.hypot(p.x - p.slot[0], p.y - p.slot[1]) > 48) return R.sfx('miss');
    p.done = true; [p.x, p.y] = p.slot;
    R.burst(p.x, p.y, p.color); R.sfx('good'); R.action();
  },
  update(dt) {
    for (const p of this.pieces) if (!p.done && p !== this.held) {
      p.x += (p.home[0] - p.x) * Math.min(1, dt * 12); p.y += (p.home[1] - p.y) * Math.min(1, dt * 12);
    }
  },
  hint() {
    const p = this.pieces.find((q) => !q.done);
    return { type: 'drag', path: [p.home, p.slot] };
  },
  shape(g, kind, x, y, r, color) {
    if (kind === 'star') return R.star(x, y, r, color);
    const n = SIDES[kind], turn = kind === 'square' ? Math.PI / 4 : -Math.PI / 2;
    g.beginPath();
    for (let i = 0; i < n; i++) g.lineTo(x + Math.cos(turn + i * 2 * Math.PI / n) * r, y + Math.sin(turn + i * 2 * Math.PI / n) * r);
    g.closePath(); g.lineJoin = 'round'; g.lineWidth = 8; g.fillStyle = g.strokeStyle = color; g.stroke(); g.fill();
  },
  draw(g) {
    R.box(30, 95, 300, 335, 28, '#f3e9d2', 8);
    for (const p of this.pieces) if (!p.done) {
      this.shape(g, p.shape, p.slot[0], p.slot[1], 32, '#c9b88f'); this.shape(g, p.shape, p.slot[0], p.slot[1] + 4, 29, '#dccda6');
    }
    for (const p of [...this.pieces].sort((a, b) => (a === this.held) - (b === this.held))) {
      const r = p === this.held ? 37 : 32;
      this.shape(g, p.shape, p.x, p.y + (p.done ? 3 : 7), r, R.shade(p.color, -0.35));
      this.shape(g, p.shape, p.x, p.y, r, p.color);
      g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(p.x - 9, p.y - 9, 7, 4, -0.7, 0, 7); g.fill();
    }
  },
};
