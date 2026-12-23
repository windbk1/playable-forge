// Stack: tap to drop the sliding layer. Whatever hangs over the edge is cut off.
const load = (src) => Object.assign(new Image(), { src });
const LAYERS = [load('art/pink.webp'), load('art/yellow.webp'), load('art/blue.webp')], COLORS = ['#ff8fb8', '#ffd97a', '#7cc4ff'];
const CHERRY = load('art/cherry.webp'), BG = load('art/bg.webp');
const WIDTH = 180, H = 46, FLOOR = 545, SWING = 105, SPEED = 1.5, PERFECT = 12, FALL = 0.14;
const yOf = (n) => FLOOR - n * H;

window.Game = {
  tower: [], cut: [], phase: 0, drop: null, squash: 0,
  init() { this.tower = [{ x: 180, w: WIDTH }]; this.phase = -Math.PI / 2; },
  top() { return this.tower[this.tower.length - 1]; },
  slide(ahead = 0) { return 180 + Math.sin(this.phase + ahead * SPEED) * SWING; },
  tap() { if (!this.drop) { this.drop = { x: this.slide(), t: 0 }; R.sfx('pick'); } },
  land(x) {
    const { x: tx, w } = this.top(), n = this.tower.length, off = x - tx, y = yOf(n);
    this.drop = null; this.phase = n % 2 ? Math.PI / 2 : -Math.PI / 2;
    if (Math.abs(off) >= w - 14) { this.cut.push({ x, w, y, v: 0, n }); R.shake(6); return R.sfx('miss'); }
    if (Math.abs(off) <= PERFECT) { this.tower.push({ x: tx, w }); R.burst(tx, y, '#ffffff', 16); }
    else {
      const d = Math.abs(off), side = Math.sign(off);
      this.tower.push({ x: tx + off / 2, w: w - d });
      this.cut.push({ x: tx + side * (w + d) / 2, w: d, y, v: 0, n });
      R.burst(tx + side * w / 2, y, COLORS[n % 3], 10);
    }
    this.squash = 1; R.sfx('good'); R.action();
  },
  update(dt) {
    this.squash = Math.max(0, this.squash - dt * 5);
    for (const c of this.cut) { c.v += 1100 * dt; c.y += c.v * dt; }
    this.cut = this.cut.filter((c) => c.y < R.bottom + 60);
    if (!this.drop) this.phase += dt * SPEED;
    else if ((this.drop.t += dt) >= FALL) this.land(this.drop.x);
  },
  hint() { return !this.drop && Math.abs(this.slide(0.04) - this.top().x) < PERFECT ? { type: 'tap', x: 180, y: 330 } : null; },
  // Three slices keep the rounded ends at any width.
  layer(g, n, x, y, w, k = 1) {
    const im = LAYERS[n % 3], s = WIDTH / im.width, cap = Math.min(im.width * 0.12, w / s / 2), h = im.height * s * k, mid = w - 2 * cap * s, top = y - h / 2 + im.height * s * (1 - k) / 2;
    g.drawImage(im, 0, 0, cap, im.height, x - w / 2, top, cap * s, h);
    if (mid > 0) g.drawImage(im, cap, 0, Math.min(mid / s, im.width - 2 * cap), im.height, x - w / 2 + cap * s - 0.5, top, mid + 1, h);
    g.drawImage(im, im.width - cap, 0, cap, im.height, x + w / 2 - cap * s, top, cap * s, h);
  },
  draw(g) {
    R.cover(BG);
    g.fillStyle = 'rgba(70,40,90,.18)'; g.beginPath(); g.ellipse(180, FLOOR + 26, 122, 14, 0, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(180, FLOOR + 20, 116, 12, 0, 0, 7); g.fill();
    const n = this.tower.length;
    this.tower.forEach((l, i) => this.layer(g, i, l.x, yOf(i), l.w, i === n - 1 ? 1 - this.squash * 0.18 : 1));
    for (const c of this.cut) this.layer(g, c.n, c.x, c.y, c.w);
    if (R.won) R.sprite(CHERRY, this.top().x, yOf(n) + 2, 34);
    else { const f = this.drop ? (this.drop.t / FALL) ** 2 : 0; this.layer(g, n, this.drop ? this.drop.x : this.slide(), yOf(n) - 62 * (1 - f), this.top().w); }
    // hint() is only set while a tap would land perfectly, too short to read as a tutorial.
    if (n === 1 && !this.drop) R.hand(180, 330);
  },
};
