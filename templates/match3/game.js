// Swap two neighbours to line up three or more. Cascades refill the board from above.
const load = (src) => Object.assign(new Image(), { src });
const CANDY = [load('art/red.webp'), load('art/yellow.webp'), load('art/blue.webp'), load('art/purple.webp'), load('art/orange.webp')];
const COLORS = ['#ff4d5e', '#ffd23f', '#3fa9ff', '#a45cff', '#ff9a2e'], BG = load('art/bg.webp');
const N = 6, CELL = 54, X0 = 180 - (N * CELL) / 2, Y0 = 140;
const pos = (i) => [X0 + (i % N + 0.5) * CELL, Y0 + (Math.floor(i / N) + 0.5) * CELL];
const cellAt = (x, y) => {
  const c = Math.floor((x - X0) / CELL), r = Math.floor((y - Y0) / CELL);
  return c < 0 || r < 0 || c >= N || r >= N ? -1 : r * N + c;
};
const near = (a, b) => Math.abs(a % N - b % N) + Math.abs(Math.floor(a / N) - Math.floor(b / N)) === 1;
const random = () => Math.floor(Math.random() * CANDY.length);

window.Game = {
  cells: [], from: -1, swap: null, wait: 0, scored: false,
  init() {
    do {
      this.cells = Array.from({ length: N * N }, (_, i) => { const [x, y] = pos(i); return { c: random(), x, y: y - 400 }; });
      for (const i of this.cells.keys()) while (this.matches(i + 1).size) this.cells[i].c = random();
    } while (!this.best());
    this.wait = 0.4;
  },
  // Every cell in a line of three or more, looking at the first `end` cells only.
  matches(end = N * N) {
    const hit = new Set(), c = (i) => this.cells[i].c;
    for (let i = 0; i < end; i++) {
      if (i % N > 1 && c(i) === c(i - 1) && c(i) === c(i - 2)) [i, i - 1, i - 2].forEach((k) => hit.add(k));
      if (i >= 2 * N && c(i) === c(i - N) && c(i) === c(i - 2 * N)) [i, i - N, i - 2 * N].forEach((k) => hit.add(k));
    }
    return hit;
  },
  flip([a, b]) { [this.cells[a], this.cells[b]] = [this.cells[b], this.cells[a]]; },
  best() {
    let best = null, top = 0;
    for (let i = 0; i < N * N; i++) for (const j of [i + 1, i + N]) {
      if (j >= N * N || !near(i, j)) continue;
      this.flip([i, j]); const n = this.matches().size; this.flip([i, j]);
      if (n > top) { top = n; best = [i, j]; }
    }
    return best;
  },
  down(x, y) { if (!this.wait) { this.from = cellAt(x, y); if (this.from >= 0) R.sfx('pick'); } },
  move(x, y) {
    const a = this.from, b = cellAt(x, y);
    if (a < 0 || b < 0 || a === b) return;
    this.from = -1;
    if (!near(a, b)) return;
    this.swap = [a, b]; this.flip(this.swap); this.wait = 0.2; this.scored = false;
  },
  up() { this.from = -1; },
  settle() {
    const hit = this.matches();
    if (!hit.size) {
      if (this.swap) { this.flip(this.swap); this.swap = null; this.wait = 0.2; R.sfx('miss'); }
      else if (!this.best()) this.init();
      return;
    }
    this.swap = null; this.wait = 0.36; R.sfx('good');
    for (const i of hit) R.burst(...pos(i), COLORS[this.cells[i].c], 7);
    for (let col = 0; col < N; col++) {
      const keep = [];
      for (let r = 0; r < N; r++) if (!hit.has(r * N + col)) keep.push(this.cells[r * N + col]);
      const missing = N - keep.length, x = pos(col)[0];
      for (let k = 0; k < missing; k++) keep.unshift({ c: random(), x, y: Y0 - (k + 0.5) * CELL });
      keep.forEach((t, r) => { this.cells[r * N + col] = t; });
    }
    if (!this.scored) { this.scored = true; R.action(); }
  },
  update(dt) {
    const k = 1 - Math.exp(-dt * 16);
    this.cells.forEach((t, i) => { const [x, y] = pos(i); t.x += (x - t.x) * k; t.y += (y - t.y) * k; });
    if (this.wait && (this.wait = Math.max(0, this.wait - dt)) === 0) this.settle();
  },
  hint() { const m = !this.wait && this.best(); return m ? { type: 'drag', path: m.map(pos) } : null; },
  draw(g) {
    R.cover(BG);
    R.box(X0 - 10, Y0 - 10, N * CELL + 20, N * CELL + 20, 24, '#7cc8ff', 8);
    for (let i = 0; i < N * N; i++) { const [x, y] = pos(i); g.fillStyle = '#eef8ff'; g.beginPath(); g.roundRect(x - 25, y - 25, 50, 50, 12); g.fill(); }
    g.save(); g.beginPath(); g.rect(X0 - 10, Y0, N * CELL + 20, N * CELL); g.clip();
    this.cells.forEach((t, i) => { const im = CANDY[t.c], w = 43 * Math.min(1, im.width / im.height); R.sprite(im, t.x, t.y, w * (i === this.from ? 1.18 : 1)); });
    g.restore();
  },
};
