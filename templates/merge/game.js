// Drag a gem onto one of the same level: they become one gem a level higher.
const load = (src) => Object.assign(new Image(), { src });
const GEMS = [load('art/gem1.webp'), load('art/gem2.webp'), load('art/gem3.webp'), load('art/gem4.webp'), load('art/gem5.webp'), load('art/gem6.webp'), load('art/gem7.webp')];
const COLORS = ['#3fe0dc', '#ffd23f', '#ff9a2e', '#ff6fc0', '#a45cff', '#3a7bff', '#ffffff'], BG = load('art/bg.webp');
const N = 4, CELL = 78, X0 = 180 - (N * CELL) / 2, Y0 = 150;
const pos = (i) => [X0 + (i % N + 0.5) * CELL, Y0 + (Math.floor(i / N) + 0.5) * CELL];
const cellAt = (x, y) => {
  const c = Math.floor((x - X0) / CELL), r = Math.floor((y - Y0) / CELL);
  return c < 0 || r < 0 || c >= N || r >= N ? -1 : r * N + c;
};

window.Game = {
  cells: [], from: -1, x: 0, y: 0, pop: {},
  init() { this.cells = [0, null, 1, null, null, 1, null, 0, 2, null, 0, null, null, 0, null, 2]; },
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
  gem(x, y, level, k = 1) { R.sprite(GEMS[level], x, y, (54 + level * 2) * k); },
  draw(g) {
    R.cover(BG);
    R.box(X0 - 12, Y0 - 12, N * CELL + 24, N * CELL + 24, 28, '#b592ff', 8);
    for (let i = 0; i < N * N; i++) {
      const [x, y] = pos(i);
      g.fillStyle = '#f4ecff'; g.beginPath(); g.roundRect(x - 36, y - 36, 72, 72, 16); g.fill();
      if (this.cells[i] !== null && i !== this.from) this.gem(x, y, this.cells[i], 1 + 0.35 * Math.sin((this.pop[i] ?? 0) * Math.PI));
    }
    if (this.from >= 0) this.gem(this.x, this.y - 10, this.cells[this.from], 1.2);
  },
};
