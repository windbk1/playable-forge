// Source game: a 5x5 pastry merge board, original vector art.
const COLORS = ['#e0a052', '#ff7fb0', '#4fb3d9', '#ff9ec4', '#ffc233'];
const N = 5, CELL = 66, X0 = 180 - (N * CELL) / 2, Y0 = 150;
const pos = (i) => [X0 + (i % N + 0.5) * CELL, Y0 + (Math.floor(i / N) + 0.5) * CELL];
const cellAt = (x, y) => {
  const c = Math.floor((x - X0) / CELL), r = Math.floor((y - Y0) / CELL);
  return c < 0 || r < 0 || c >= N || r >= N ? -1 : r * N + c;
};

window.Game = {
  cells: [], from: -1, x: 0, y: 0, pop: {},
  init() { this.cells = [0, 1, null, 2, 0, null, 3, 0, null, 1, 1, null, 4, null, 2, 0, 2, null, 1, null, null, 0, 1, null, 0]; },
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
  // Vector pastries, drawn around 0,0 in a 60x60 box.
  gem(g, x, y, level, k = 1) {
    const O = '#6b3a1e', dot = (px, py, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); };
    const shape = (c, path) => { g.beginPath(); path(); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = O; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke(); };
    g.save(); g.translate(x, y); g.scale(k, k);
    if (level === 0) { shape('#e0a052', () => g.arc(0, 0, 22, 0, 7)); [[-9, -8], [7, -11], [11, 5], [-3, 3], [-11, 9], [3, 14]].forEach(([a, b]) => dot(a, b, 3.6, O)); }
    if (level === 1) {
      shape('#d99548', () => g.arc(0, 1, 25, 0, 7)); shape('#ff7fb0', () => { for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.283, r = 21 + Math.sin(a * 6) * 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r - 1); } });
      ['#fff27a', '#7ae0ff', '#ffffff', '#fff27a', '#7ae0ff', '#ffffff', '#fff27a'].forEach((c, i) => { g.save(); g.rotate(i * 0.9); g.fillStyle = c; g.fillRect(11, -2, 7, 3.6); g.restore(); });
      shape('#c98440', () => g.arc(0, 0, 8, 0, 7));
    }
    if (level === 2) {
      shape('#4fb3d9', () => { g.moveTo(-19, 4); g.lineTo(19, 4); g.lineTo(13, 27); g.lineTo(-13, 27); });
      g.strokeStyle = '#2f86ab'; g.lineWidth = 2.5; [-9, 0, 9].forEach((a) => { g.beginPath(); g.moveTo(a, 7); g.lineTo(a * 0.75, 24); g.stroke(); });
      shape('#fff0c9', () => { g.moveTo(-23, 5); g.quadraticCurveTo(-29, -9, -15, -11); g.quadraticCurveTo(-13, -23, 0, -24); g.quadraticCurveTo(13, -23, 15, -11); g.quadraticCurveTo(29, -9, 23, 5); });
      shape('#ef3e4a', () => g.arc(0, -24, 6, 0, 7));
    }
    if (level === 3) {
      shape('#8a4a24', () => g.roundRect(-26, -4, 52, 28, 5)); shape('#ff9ec4', () => { g.moveTo(-26, -8); g.lineTo(26, -8); g.lineTo(26, 6); [17, 8.6, 0, -8.6, -17, -26].forEach((a) => g.quadraticCurveTo(a + 4.3, 15, a, 5)); });
      g.fillStyle = '#ffe3a3'; g.fillRect(-24.5, 14, 49, 4); [-14, 0, 14].forEach((a) => { g.fillStyle = '#6fd1ff'; g.fillRect(a - 2, -21, 4, 12); dot(a, -24, 3.6, '#ffb400'); });
    }
    if (level === 4) {
      shape('#ffc233', () => { g.moveTo(-26, 18); g.lineTo(-28, -14); g.lineTo(-13, 0); g.lineTo(0, -24); g.lineTo(13, 0); g.lineTo(28, -14); g.lineTo(26, 18); });
      shape('#ff8f1f', () => g.roundRect(-26, 15, 52, 10, 4)); dot(0, 5, 5, '#ef3e4a'); dot(-15, 8, 3.5, '#4fb3d9'); dot(15, 8, 3.5, '#4fb3d9');
    }
    g.restore();
  },
  draw(g) {
    R.box(X0 - 12, Y0 - 12, N * CELL + 24, N * CELL + 24, 24, '#c98a55', 8);
    for (let i = 0; i < N * N; i++) {
      const [x, y] = pos(i);
      g.fillStyle = '#fff6e6'; g.beginPath(); g.roundRect(x - 31, y - 31, 62, 62, 10); g.fill();
      if (this.cells[i] !== null && i !== this.from) this.gem(g, x, y, this.cells[i], 1 + 0.35 * Math.sin((this.pop[i] ?? 0) * Math.PI));
    }
    if (this.from >= 0) this.gem(g, this.x, this.y - 10, this.cells[this.from], 1.2);
    R.text('Bakery level 12', 180, 540, 22);
  },
};
