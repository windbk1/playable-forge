// Drag the hole under things to swallow them. It grows, and bigger things start to fit.
const load = (src) => Object.assign(new Image(), { src });
const ART = [load('art/donut.webp'), load('art/icecream.webp'), load('art/cupcake.webp'), load('art/pizza.webp'), load('art/ball.webp'), load('art/gift.webp')], BG = load('art/bg.webp');
const START = 25, GROW = 1.9, TOP = 105, BOTTOM = 610, FALL = 0.28;
// [how many, half size]: the big ones only fit after the small ones are eaten.
const SIZES = [[3, 38], [5, 27], [11, 18]];

window.Game = {
  hole: { x: 180, y: 540, r: START, show: START }, items: [], grab: null,
  init() {
    for (const [count, r] of SIZES) for (let i = 0, tries = 0; i < count && tries < 3000; tries++) {
      const x = 20 + r + Math.random() * (320 - 2 * r), y = TOP + r + Math.random() * (BOTTOM - TOP - 2 * r);
      if (Math.hypot(x - this.hole.x, y - this.hole.y) < r + 60 || this.items.some((o) => Math.hypot(x - o.x, y - o.y) < r + o.r + 5)) continue;
      this.items.push({ x, y, r, art: this.items.length % ART.length, fall: 0, wobble: 0 }); i++;
    }
  },
  fits(o) { return o.r < this.hole.r * 0.95; },
  down(x, y) { this.grab = [x - this.hole.x, y - this.hole.y]; },
  move(x, y) {
    if (!this.grab) return;
    this.hole.x = Math.max(20, Math.min(340, x - this.grab[0])); this.hole.y = Math.max(TOP, Math.min(BOTTOM, y - this.grab[1]));
  },
  up() { this.grab = null; },
  update(dt) {
    const h = this.hole;
    h.show += (h.r - h.show) * (1 - Math.exp(-dt * 10));
    for (const o of this.items) {
      if (o.fall) { o.fall += dt / FALL; o.x += (h.x - o.x) * dt * 14; o.y += (h.y - o.y) * dt * 14; continue; }
      const near = Math.hypot(o.x - h.x, o.y - h.y) < h.r * 0.8;
      o.wobble = near ? o.wobble + dt * 30 : 0;
      if (near && this.fits(o)) { o.fall = 0.01; R.sfx('pick'); }
    }
    for (const o of this.items.filter((k) => k.fall >= 1)) {
      this.items.splice(this.items.indexOf(o), 1); h.r += GROW; R.burst(h.x, h.y, '#ffd23f', 8); R.sfx('good'); R.action();
      if (R.ended) return;
    }
  },
  hint() {
    const h = this.hole, far = (o) => Math.hypot(o.x - h.x, o.y - h.y);
    const o = this.items.filter((k) => !k.fall && this.fits(k)).sort((a, b) => far(a) - far(b))[0];
    return o ? { type: 'drag', path: [[h.x, h.y], [o.x, o.y]] } : null;
  },
  draw(g) {
    const h = this.hole, r = h.show, disc = (k, dy, color) => { g.fillStyle = color; g.beginPath(); g.ellipse(h.x, h.y + dy, r * k, r * k, 0, 0, 7); g.fill(); };
    const paint = (o, k) => { const im = ART[o.art]; R.sprite(im, o.x + Math.sin(o.wobble) * 2, o.y, 2 * o.r * k * Math.min(1, im.width / im.height)); };
    R.cover(BG);
    disc(1.16, 0, '#ffffff'); disc(1.08, 0, '#ff5f8f'); disc(1, 0, '#2a1b4a');
    g.save(); g.beginPath(); g.arc(h.x, h.y, r, 0, 7); g.clip(); disc(1, r * 0.22, '#150c2b');
    for (const o of this.items) if (o.fall) paint(o, 1 - 0.75 * Math.min(1, o.fall));
    g.restore();
    for (const o of this.items) if (!o.fall) { g.fillStyle = 'rgba(60,30,80,.2)'; g.beginPath(); g.ellipse(o.x, o.y + o.r * 0.85, o.r * 0.85, o.r * 0.3, 0, 0, 7); g.fill(); paint(o, 1); }
  },
};
