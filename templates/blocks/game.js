// Block puzzle: drag a piece onto the board, full rows and columns clear. Edit LEVEL and SHAPES.
const load = (src) => Object.assign(new Image(), { src });
const ART = { R: load('art/red.webp'), Y: load('art/yellow.webp'), B: load('art/blue.webp'), P: load('art/purple.webp'), O: load('art/orange.webp') };
const COLORS = { R: '#ff4d5e', Y: '#ffd23f', B: '#3fa9ff', P: '#a45cff', O: '#ff9a2e' }, BG = load('art/bg.webp');
const LEVEL = ['........', '........', '........', 'RRYY..BB', 'OOPP..RR', 'BB...YYP', 'Y.PPRROO', 'YYBPPR..'];
const SHAPES = [['##', '##'], ['###'], ['#'], ['##'], ['#', '#'], ['#', '#', '#'], ['#.', '##'], ['##', '.#'], ['###', '.#.']]
  .map((rows) => ({ w: rows[0].length, h: rows.length, cells: rows.flatMap((row, y) => [...row].flatMap((v, x) => (v === '#' ? [[x, y]] : []))) }));
const N = 8, CELL = 39, X0 = 24, Y0 = 102, TRAY = [[68, 515], [180, 515], [292, 515]], LIFT = 60;

window.Game = {
  board: [], tray: [], held: -1, x: 0, y: 0, plan: null,
  init() {
    this.board = LEVEL.map((row) => [...row].map((v) => (v === '.' ? null : v)));
    this.tray = [[0, 'P'], [1, 'O'], [2, 'B']].map(([s, k]) => ({ s: SHAPES[s], k }));
    this.plan = this.best(this.tray);
  },
  fits(s, c, r) { return s.cells.every(([x, y]) => this.board[r + y]?.[c + x] === null); },
  full(s, c, r) {
    const on = (x, y) => this.board[y][x] !== null || s.cells.some(([a, b]) => a + c === x && b + r === y), all = [...Array(N).keys()];
    return { rows: all.filter((y) => all.every((x) => on(x, y))), cols: all.filter((x) => all.every((y) => on(x, y))) };
  },
  // Most lines cleared first, then the fullest row.
  best(pieces) {
    let best = null;
    pieces.forEach(({ s }, i) => {
      for (let r = 0; r <= N - s.h; r++) for (let c = 0; c <= N - s.w; c++) {
        if (!this.fits(s, c, r)) continue;
        const f = this.full(s, c, r), lines = f.rows.length + f.cols.length;
        const score = lines * 100 + this.board[r].filter(Boolean).length + s.w + r / 10;
        if (!best || score > best.score) best = { i, c, r, lines, score };
      }
    });
    return best;
  },
  deal(i) {
    const k = 'RYBPO'[Math.floor(Math.random() * 5)], all = SHAPES.map((s) => ({ s, k }));
    this.tray[i] = all[Math.floor(Math.random() * all.length)];
    this.plan = this.best(this.tray);
    // Always leave a piece that clears a line, when the board has one.
    if (!this.plan?.lines) { const m = this.best(all); if (m === null) return this.init(); this.tray[i] = all[m.i]; this.plan = { ...m, i }; }
  },
  target() {
    const { s } = this.tray[this.held], c = Math.round((this.x - X0) / CELL - s.w / 2), r = Math.round((this.y - LIFT - Y0) / CELL - s.h / 2);
    return this.fits(s, c, r) ? [c, r] : null;
  },
  down(x, y) {
    this.held = TRAY.findIndex(([a, b]) => Math.abs(x - a) < 56 && Math.abs(y - b) < 60);
    this.x = x; this.y = y; if (this.held >= 0) R.sfx('pick');
  },
  move(x, y) { this.x = x; this.y = y; },
  up(x, y) {
    if (this.held < 0) return;
    this.x = x; this.y = y;
    const i = this.held, at = this.target(), { s, k } = this.tray[i];
    this.held = -1;
    if (!at) return R.sfx('miss');
    const { rows, cols } = this.full(s, ...at);
    for (const [a, b] of s.cells) this.board[at[1] + b][at[0] + a] = k;
    const clear = (c, r) => { if (this.board[r][c]) R.burst(X0 + (c + 0.5) * CELL, Y0 + (r + 0.5) * CELL, COLORS[this.board[r][c]], 6); this.board[r][c] = null; };
    for (let n = 0; n < N; n++) { rows.forEach((r) => clear(n, r)); cols.forEach((c) => clear(c, n)); }
    this.deal(i);
    if (rows.length + cols.length) { R.shake(6); R.sfx('good'); }
    for (let n = rows.length + cols.length; n > 0; n--) R.action();
  },
  update() {},
  hint() {
    const { i, c, r } = this.plan, { s } = this.tray[i];
    return { type: 'drag', path: [TRAY[i], [X0 + (c + s.w / 2) * CELL, Y0 + (r + s.h / 2) * CELL + LIFT]] };
  },
  piece({ s, k }, x, y, size) { for (const [a, b] of s.cells) R.sprite(ART[k], x + (a + 0.5 - s.w / 2) * size, y + (b + 0.5 - s.h / 2) * size, size - 1); },
  draw(g) {
    R.cover(BG);
    R.box(X0 - 10, Y0 - 10, N * CELL + 20, N * CELL + 20, 22, '#ffb27a', 8);
    const at = this.held >= 0 ? this.target() : null, f = at && this.full(this.tray[this.held].s, ...at);
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const x = X0 + c * CELL, y = Y0 + r * CELL, k = this.board[r][c];
      g.fillStyle = '#fff4e6'; g.beginPath(); g.roundRect(x + 1.5, y + 1.5, CELL - 3, CELL - 3, 8); g.fill();
      if (k) R.sprite(ART[k], x + CELL / 2, y + CELL / 2, CELL - 1);
      if (f && (f.rows.includes(r) || f.cols.includes(c))) { g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.roundRect(x + 1.5, y + 1.5, CELL - 3, CELL - 3, 8); g.fill(); }
    }
    if (at) { const { s } = this.tray[this.held]; g.globalAlpha = 0.45; this.piece(this.tray[this.held], X0 + (at[0] + s.w / 2) * CELL, Y0 + (at[1] + s.h / 2) * CELL, CELL); g.globalAlpha = 1; }
    R.box(14, 458, 332, 114, 24, '#fff4e6', 6);
    this.tray.forEach((p, i) => { if (i !== this.held) this.piece(p, ...TRAY[i], 28); });
    if (this.held >= 0) this.piece(this.tray[this.held], this.x, this.y - LIFT, CELL);
  },
};
