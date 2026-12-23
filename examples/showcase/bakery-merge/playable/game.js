// merge template with the sprites cut from gameplay.mp4 (see crops.json).
const load = (src) => Object.assign(new Image(), { src });
const ART = [load('art/cookie.png'), load('art/donut.png'), load('art/cupcake.png'), load('art/cake.png'), load('art/crown.png')], BG = load('art/bg.jpg');
const scene = (g, hud) => {
  const w = R.right - R.left, h = R.bottom - R.top, k = Math.max(w / BG.width, h / BG.height);
  g.drawImage(BG, R.left + (w - BG.width * k) / 2, R.bottom - BG.height * k, BG.width * k, BG.height * k);
  if (!R.ended) R.box(14, 8, 332, 66, 24, hud, 5);
};
const COLORS = ['#e0a052', '#ff7fb0', '#4fb3d9', '#ff9ec4', '#ffc233'];
const N = 4, CELL = 78, X0 = 180 - (N * CELL) / 2, Y0 = 150;
const pos = (i) => [X0 + (i % N + 0.5) * CELL, Y0 + (Math.floor(i / N) + 0.5) * CELL];
const cellAt = (x, y) => {
  const c = Math.floor((x - X0) / CELL), r = Math.floor((y - Y0) / CELL);
  return c < 0 || r < 0 || c >= N || r >= N ? -1 : r * N + c;
};

window.Game = {
  cells: [], from: -1, x: 0, y: 0, pop: {},
  init() { this.cells = [0, null, 1, null, null, 2, null, 0, 3, null, null, null, null, null, null, null]; },
  pair() {
    for (let i = 0; i < N * N; i++) for (let j = i + 1; j < N * N; j++) if (this.cells[i] !== null && this.cells[i] === this.cells[j]) return [i, j];
    return null;
  },
  down(x, y) {
    const i = cellAt(x, y);
    if (i < 0 || this.cells[i] === null) return;
    this.from = i; this.x = x; this.y = y; R.sfx('pick');
  },
  move(x, y) { this.x = x; this.y = y; },
  up(x, y) {
    const a = this.from, b = cellAt(x, y);
    this.from = -1;
    if (a < 0 || b < 0 || a === b) return;
    if (this.cells[b] === null) { this.cells[b] = this.cells[a]; this.cells[a] = null; return; }
    if (this.cells[a] !== this.cells[b]) return R.sfx('miss');
    this.cells[a] = null; this.cells[b] = Math.min(this.cells[b] + 1, COLORS.length - 1); this.pop[b] = 1;
    R.burst(...pos(b), COLORS[this.cells[b]]); R.sfx('good');
    // Always keep one legal merge on the board.
    if (!this.pair()) {
      const empty = this.cells.findIndex((v) => v === null), level = this.cells.find((v) => v !== null);
      this.cells[empty] = level; this.pop[empty] = 1;
    }
    R.action();
  },
  update(dt) { for (const k in this.pop) if ((this.pop[k] -= dt * 4) <= 0) delete this.pop[k]; },
  hint() { const [a, b] = this.pair(); return { type: 'drag', path: [pos(a), pos(b)] }; },
  gem(g, x, y, level, k = 1) {
    const im = ART[level], s = 64 * k / Math.max(im.width, im.height);
    g.drawImage(im, x - im.width * s / 2, y - im.height * s / 2, im.width * s, im.height * s);
  },
  draw(g) {
    scene(g, '#ff6f91');
    R.box(X0 - 12, Y0 - 12, N * CELL + 24, N * CELL + 24, 24, '#ff9db5', 8);
    for (let i = 0; i < N * N; i++) {
      const [x, y] = pos(i);
      g.fillStyle = '#fffaf3'; g.beginPath(); g.roundRect(x - 35, y - 35, 70, 70, 14); g.fill();
      if (this.cells[i] !== null && i !== this.from) this.gem(g, x, y, this.cells[i], 1 + 0.35 * Math.sin((this.pop[i] ?? 0) * Math.PI));
    }
    if (this.from >= 0) this.gem(g, this.x, this.y - 10, this.cells[this.from], 1.2);
    R.box(70, 498, 220, 44, 22, '#ff6f91', 5); R.text('Bake the crown!', 180, 521, 22); this.gem(g, 180, 588, 4, 1 + 0.06 * Math.sin(R.t * 4));
  },
};
