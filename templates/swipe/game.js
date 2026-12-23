// Swipe a tile in its arrow direction; it leaves if nothing is in the way. Edit LEVEL (U R D L, . = empty).
const BG = Object.assign(new Image(), { src: 'art/bg.webp' });
const LEVEL = ['URR', 'LUD', 'LDR'];
const DIR = { U: [0, -1], R: [1, 0], D: [0, 1], L: [-1, 0] };
const COLOR = { U: '#ff6f7d', R: '#ffb627', D: '#38b6ff', L: '#a678ff' };
const N = LEVEL.length, CELL = 92, X0 = 180 - (N * CELL) / 2, Y0 = 330 - (N * CELL) / 2;
const center = (t) => [X0 + (t.c + 0.5) * CELL, Y0 + (t.r + 0.5) * CELL];

window.Game = {
  tiles: [], start: null,
  init() { LEVEL.forEach((row, r) => [...row].forEach((d, c) => { if (d !== '.') this.tiles.push({ r, c, d, x: 0, y: 0, v: 0, bump: 0 }); })); },
  free(t) {
    const [dx, dy] = DIR[t.d];
    return !this.tiles.some((o) => o !== t && !o.v && (dx ? o.r === t.r && (o.c - t.c) * dx > 0 : o.c === t.c && (o.r - t.r) * dy > 0));
  },
  down(x, y) {
    const t = this.tiles.find((o) => !o.v && Math.abs(center(o)[0] - x) < CELL / 2 && Math.abs(center(o)[1] - y) < CELL / 2);
    this.start = t ? { t, x, y } : null;
  },
  move(x, y) {
    if (!this.start) return;
    const { t, x: sx, y: sy } = this.start, dx = x - sx, dy = y - sy;
    if (Math.hypot(dx, dy) < 28) return;
    this.start = null;
    const [ax, ay] = DIR[t.d];
    if (dx * ax + dy * ay < 20 || !this.free(t)) { t.bump = 1; R.shake(4); return R.sfx('miss'); }
    t.v = 300; R.burst(...center(t), COLOR[t.d], 8); R.sfx('good'); R.action();
  },
  up() { this.start = null; },
  update(dt) {
    for (const t of this.tiles) {
      t.bump = Math.max(0, t.bump - dt * 4);
      if (t.v) { t.v += 2600 * dt; t.x += DIR[t.d][0] * t.v * dt; t.y += DIR[t.d][1] * t.v * dt; }
    }
    this.tiles = this.tiles.filter((t) => Math.hypot(t.x, t.y) < 1600);
  },
  hint() {
    const t = this.tiles.find((o) => !o.v && this.free(o));
    if (!t) return null;
    const [x, y] = center(t), [dx, dy] = DIR[t.d];
    return { type: 'drag', path: [[x, y], [x + dx * 80, y + dy * 80]] };
  },
  draw(g) {
    R.cover(BG);
    R.box(X0 - 14, Y0 - 14, N * CELL + 28, N * CELL + 28, 30, '#e9fffa', 8);
    for (const t of this.tiles) {
      const [cx, cy] = center(t), [dx, dy] = DIR[t.d], b = Math.sin(t.bump * 12) * 6 * t.bump;
      g.save(); g.translate(cx + t.x + dx * b, cy + t.y + dy * b);
      R.box(-41, -43, 82, 78, 22, COLOR[t.d], 8);
      g.translate(0, -3); g.rotate(Math.atan2(dy, dx)); g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(26, 0); g.lineTo(2, -22); g.lineTo(2, -9); g.lineTo(-24, -9); g.lineTo(-24, 9); g.lineTo(2, 9); g.lineTo(2, 22); g.closePath(); g.stroke(); g.fill();
      g.restore();
    }
  },
};
