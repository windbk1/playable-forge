// Swipe through the fruit, leave the bombs alone.
const load = (src) => Object.assign(new Image(), { src });
const FRUIT = [load('art/strawberry.webp'), load('art/orange.webp'), load('art/lemon.webp'), load('art/plum.webp'), load('art/peach.webp')];
const JUICE = ['#ff4d5e', '#ff9a2e', '#ffe14d', '#a45cff', '#ffab7a'], BOMB = load('art/bomb.webp'), BG = load('art/bg.webp');
const SIZE = 84, HIT = 40, GRAVITY = 420, STUN = 0.7;

window.Game = {
  items: [], halves: [], trail: [], last: null, wait: 0, wave: 0, stun: 0,
  init() { this.throw(0, 180); },
  throw(art, x) { this.items.push({ art, x, y: 690, vx: (180 - x) * 0.06, vy: -(560 + Math.random() * 90), a: 0, va: (Math.random() - 0.5) * 5 }); },
  down(x, y) { this.last = [x, y]; this.trail = [{ x, y, life: 1 }]; },
  move(x, y) {
    if (!this.last || this.stun) return;
    const [px, py] = this.last, angle = Math.atan2(y - py, x - px), len = Math.hypot(x - px, y - py);
    if (len < 4) return;
    this.last = [x, y]; this.trail.push({ x, y, life: 1 });
    for (const f of [...this.items]) {
      const k = Math.max(0, Math.min(1, ((f.x - px) * (x - px) + (f.y - py) * (y - py)) / len ** 2));
      if (Math.hypot(f.x - px - k * (x - px), f.y - py - k * (y - py)) < HIT) this.cut(f, angle);
      if (R.ended) return;
    }
  },
  up() { this.last = null; },
  cut(f, angle) {
    this.items.splice(this.items.indexOf(f), 1);
    if (f.art < 0) { this.stun = STUN; R.burst(f.x, f.y, '#4a4a5e', 26); R.shake(12); return R.sfx('miss'); }
    for (const side of [-1, 1]) this.halves.push({ ...f, cut: angle - f.a, side, vx: f.vx - Math.sin(angle) * side * 110, vy: -120 + Math.cos(angle) * side * 90, va: side * 3 });
    R.burst(f.x, f.y, JUICE[f.art], 18); R.sfx('good'); R.action();
  },
  update(dt) {
    this.stun = Math.max(0, this.stun - dt);
    for (const f of [...this.items, ...this.halves]) {
      f.vy += GRAVITY * dt;
      // The first fruit waits in the air until the player has learned the swipe.
      if (R.tutorial && f.vy > 0) f.vy = 0;
      f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.va * dt;
    }
    this.items = this.items.filter((f) => f.y < 720); this.halves = this.halves.filter((f) => f.y < 720);
    for (const p of this.trail) p.life -= dt * 5;
    this.trail = this.trail.filter((p) => p.life > 0);
    if (this.items.length) this.wait = 0.35;
    else if ((this.wait -= dt) <= 0) {
      const n = 3, at = Math.floor(Math.random() * 5), bomb = ++this.wave % 2 ? -1 : Math.floor(Math.random() * n);
      for (let i = 0; i < n; i++) this.throw(i === bomb ? -1 : (at + i) % 5, 180 + (i - (n - 1) / 2) * 120);
    }
  },
  hint() {
    if (this.stun) return null;
    const bombs = this.items.filter((f) => f.art < 0);
    const f = this.items.find((k) => k.art >= 0 && Math.abs(k.vy) < 110 && bombs.every((b) => Math.hypot(b.x - k.x, b.y - k.y) > 95));
    return f ? { type: 'drag', path: [[f.x - 52, f.y + 16], [f.x + 52, f.y - 16]] } : null;
  },
  draw(g) {
    R.cover(BG);
    const paint = (f) => { const im = f.art < 0 ? BOMB : FRUIT[f.art]; R.sprite(im, 0, 0, SIZE * Math.min(1, im.width / im.height)); };
    for (const f of this.halves) {
      g.save(); g.translate(f.x, f.y); g.rotate(f.a + f.cut); g.beginPath(); g.rect(-70, f.side < 0 ? -70 : 0, 140, 70); g.clip();
      g.save(); g.rotate(-f.cut); paint(f); g.restore();
      g.fillStyle = R.shade(JUICE[f.art], 0.55); g.beginPath(); g.ellipse(0, 0, SIZE * 0.4, 9, 0, 0, 7); g.fill(); g.restore();
    }
    for (const f of this.items) { g.save(); g.translate(f.x, f.y); g.rotate(f.a); paint(f); g.restore(); }
    g.lineCap = 'round'; g.strokeStyle = this.stun ? '#8a8aa0' : '#ffffff';
    for (let i = 1; i < this.trail.length; i++) {
      const a = this.trail[i - 1], b = this.trail[i];
      g.lineWidth = 12 * b.life; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
  },
};
