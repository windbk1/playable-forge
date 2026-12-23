// Bubble shooter: aim, release, pop three or more. Edit LEVEL to change the board.
const load = (src) => Object.assign(new Image(), { src });
const ART = { R: load('art/red.webp'), Y: load('art/yellow.webp'), B: load('art/blue.webp'), P: load('art/purple.webp') };
const COLORS = { R: '#ff4d5e', Y: '#ffd23f', B: '#3fa9ff', P: '#a45cff' }, CANNON = load('art/cannon.webp'), BG = load('art/bg.webp');
const LEVEL = ['RRYYBBPPR', 'RYPBYPRR', 'BBPPYYRBB', 'BRRPYBBY', 'YYRPPBYYR', 'YBBRRPPR'];
const D = 38, ROW = 33, X0 = 9, Y0 = 108, GUN = [180, 560], SPEED = 900;
const pos = (r, c) => [X0 + D / 2 + c * D + (r % 2) * D / 2, Y0 + r * ROW];
const width = (r) => 9 - (r % 2);
const around = (r, c) => [[r, c - 1], [r, c + 1], ...[r - 1, r + 1].flatMap((q) => [[q, c - 1 + (r % 2)], [q, c + (r % 2)]])];

window.Game = {
  grid: new Map(), color: 'R', next: 'Y', shot: null, angle: null, move1: null, fall: [],
  init() {
    LEVEL.forEach((row, r) => [...row].forEach((k, c) => this.grid.set(`${r},${c}`, k)));
    this.reload();
  },
  bubbles() { return [...this.grid].map(([key, k]) => { const [r, c] = key.split(',').map(Number); return { key, k, r, c, x: pos(r, c)[0], y: pos(r, c)[1] }; }); },
  step(b, d) {
    b.x += Math.sin(b.a) * d; b.y -= Math.cos(b.a) * d;
    if (b.x < X0 + D / 2) { b.x = 2 * X0 + D - b.x; b.a = -b.a; }
    if (b.x > 360 - X0 - D / 2) { b.x = 720 - 2 * X0 - D - b.x; b.a = -b.a; }
  },
  lands(b, all) { return b.y <= Y0 || all.some((o) => Math.hypot(o.x - b.x, o.y - b.y) < D * 0.86); },
  slot(b) {
    let best = null, near = Infinity;
    for (let r = 0; r < 14; r++) for (let c = 0; c < width(r); c++) {
      const [x, y] = pos(r, c), d = Math.hypot(x - b.x, y - b.y);
      if (d < near && !this.grid.has(`${r},${c}`)) { near = d; best = [r, c]; }
    }
    return best;
  },
  group(r, c, k) {
    const seen = new Set([`${r},${c}`]), todo = [[r, c]];
    while (todo.length) for (const [q, d] of around(...todo.pop())) {
      const key = `${q},${d}`;
      if (!seen.has(key) && this.grid.get(key) === k) { seen.add(key); todo.push([q, d]); }
    }
    return seen;
  },
  // The angle that joins the biggest group of color k.
  best(k) {
    const all = this.bubbles(); let top = { n: 0, a: 0 };
    for (let a = -1.15; a <= 1.15; a += 0.04) {
      const b = { x: GUN[0], y: GUN[1], a };
      while (!this.lands(b, all)) this.step(b, 8);
      const n = this.group(...this.slot(b), k).size;
      if (n > top.n) top = { n, a };
    }
    return top;
  },
  reload() {
    this.color = this.next; this.move1 = this.best(this.color);
    // Never hand out a bubble that cannot pop anything.
    if (this.move1.n < 3) for (const k of Object.keys(ART)) { const m = this.best(k); if (m.n > this.move1.n) { this.color = k; this.move1 = m; } }
    this.next = Object.keys(ART)[Math.floor(Math.random() * 4)];
  },
  aim(x, y) { this.angle = Math.max(-1.25, Math.min(1.25, Math.atan2(x - GUN[0], Math.max(1, GUN[1] - y)))); },
  down(x, y) { if (!this.shot) this.aim(x, y); },
  move(x, y) { if (this.angle !== null) this.aim(x, y); },
  up() {
    if (this.angle === null) return;
    this.shot = { x: GUN[0], y: GUN[1], a: this.angle, k: this.color }; this.angle = null; R.sfx('pick');
  },
  land() {
    const [r, c] = this.slot(this.shot), k = this.shot.k, group = this.group(r, c, k);
    this.grid.set(`${r},${c}`, k); this.shot = null;
    if (group.size < 3) { R.sfx('miss'); return this.reload(); }
    for (const b of this.bubbles()) if (group.has(b.key)) { this.grid.delete(b.key); R.burst(b.x, b.y, COLORS[k], 9); }
    const held = new Set(), todo = this.bubbles().filter((b) => b.r === 0).map((b) => [b.r, b.c]);
    todo.forEach((p) => held.add(p.join()));
    while (todo.length) for (const p of around(...todo.pop())) if (this.grid.has(p.join()) && !held.has(p.join())) { held.add(p.join()); todo.push(p); }
    for (const b of this.bubbles()) if (!held.has(b.key)) { this.grid.delete(b.key); this.fall.push({ ...b, v: -80 }); }
    R.shake(5); R.sfx('good'); R.action();
    this.grid.size ? this.reload() : this.init();
  },
  update(dt) {
    for (const f of this.fall) { f.v += 900 * dt; f.y += f.v * dt; }
    this.fall = this.fall.filter((f) => f.y < R.bottom + 40);
    if (!this.shot) return;
    const all = this.bubbles();
    for (let d = SPEED * dt; d > 0 && this.shot; d -= 8) { this.step(this.shot, Math.min(8, d)); if (this.lands(this.shot, all)) this.land(); }
  },
  hint() { return this.shot ? null : { type: 'tap', x: GUN[0] + Math.sin(this.move1.a) * 130, y: GUN[1] - Math.cos(this.move1.a) * 130 }; },
  draw(g) {
    R.cover(BG);
    for (const b of this.bubbles()) R.sprite(ART[b.k], b.x, b.y, D);
    for (const f of this.fall) R.sprite(ART[f.k], f.x, f.y, D);
    const a = this.angle ?? (R.tutorial ? this.move1.a : 0);
    if (!this.shot && (this.angle !== null || R.tutorial)) {
      const b = { x: GUN[0], y: GUN[1], a }, all = this.bubbles();
      for (let i = 0; !this.lands(b, all); i++) { this.step(b, 8); if (i % 3 === 0 && i > 6) { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(b.x, b.y, 4, 0, 7); g.fill(); } }
    }
    g.save(); g.translate(...GUN); g.rotate(a); R.sprite(CANNON, 0, 8, 62); g.restore();
    if (this.shot) R.sprite(ART[this.shot.k], this.shot.x, this.shot.y, D);
    else R.sprite(ART[this.color], GUN[0] + Math.sin(a) * 52, GUN[1] - Math.cos(a) * 52, D);
    R.sprite(ART[this.next], GUN[0] - 84, GUN[1] + 26, 28);
  },
};
