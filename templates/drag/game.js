// Drag each piece onto its matching slot. Edit PIECES to change art, burst colors and slot positions.
const load = (src) => Object.assign(new Image(), { src });
const BG = load('art/bg.webp');
const PIECES = [
  { art: load('art/circle.webp'), color: '#ff595e', slot: [100, 170] },
  { art: load('art/square.webp'), color: '#ffca3a', slot: [260, 170] },
  { art: load('art/star.webp'), color: '#8ac926', slot: [180, 260] },
  { art: load('art/triangle.webp'), color: '#1fb6ff', slot: [100, 350] },
  { art: load('art/hex.webp'), color: '#ff7bd5', slot: [260, 350] },
];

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
  draw(g) {
    R.cover(BG);
    R.box(30, 95, 300, 335, 28, '#fff8ea', 8);
    g.globalAlpha = 0.25;
    for (const p of this.pieces) if (!p.done) R.sprite(p.art, ...p.slot, 76);
    g.globalAlpha = 1;
    for (const p of [...this.pieces].sort((a, b) => (a === this.held) - (b === this.held))) R.sprite(p.art, p.x, p.y, p === this.held ? 90 : 78);
  },
};
