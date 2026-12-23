// Slingshot: pull back, release, hit the targets. Edit TARGETS to change the level.
const load = (src) => Object.assign(new Image(), { src });
const TARGET = load('art/target.webp'), BALL = load('art/ball.webp'), FRAME = load('art/slingshot.webp'), BG = load('art/bg.webp');
const TARGETS = [[180, 150], [75, 215], [285, 215], [180, 270]];
const SLING = [180, 500], G = 700, POWER = 9, MAX = 110, FLIGHT = 0.75;

window.Game = {
  pull: null, ball: null, targets: [],
  init() { this.targets = TARGETS.map(([x, y]) => ({ x, y })); },
  velocity([px, py]) { return [(SLING[0] - px) * POWER, (SLING[1] - py) * POWER]; },
  aim(x, y) {
    const dx = x - SLING[0], dy = y - SLING[1], k = Math.min(1, MAX / (Math.hypot(dx, dy) || 1));
    this.pull = [SLING[0] + dx * k, SLING[1] + dy * k];
  },
  down(x, y) { if (!this.ball && Math.hypot(x - SLING[0], y - SLING[1]) < 70) this.aim(x, y); },
  move(x, y) { if (this.pull) this.aim(x, y); },
  up() {
    if (!this.pull) return;
    const [vx, vy] = this.velocity(this.pull);
    if (Math.hypot(vx, vy) > 150) { this.ball = { x: this.pull[0], y: this.pull[1], vx, vy, trail: [] }; R.sfx('pick'); }
    this.pull = null;
  },
  update(dt) {
    const b = this.ball;
    if (!b) return;
    for (let s = 0; s < 4; s++) {
      const h = dt / 4;
      b.x += b.vx * h; b.y += b.vy * h + G * h * h / 2; b.vy += G * h;
      const i = this.targets.findIndex((t) => Math.hypot(t.x - b.x, t.y - b.y) < 42);
      if (i >= 0) {
        const [t] = this.targets.splice(i, 1);
        R.burst(t.x, t.y, '#ff5d5d', 20); R.shake(8); R.sfx('good'); this.ball = null;
        return R.action();
      }
    }
    b.trail.push([b.x, b.y]); if (b.trail.length > 12) b.trail.shift();
    if (b.y > R.bottom + 40 || b.x < R.left - 40 || b.x > R.right + 40) { this.ball = null; R.sfx('miss'); }
  },
  // Solves the pull whose arc passes through the target after FLIGHT seconds.
  hint() {
    if (this.ball || !this.targets.length) return null;
    const t = this.targets[0], k = POWER * FLIGHT;
    const x = SLING[0] - (t.x - SLING[0]) / (k - 1), y = SLING[1] - (t.y - SLING[1] - G * FLIGHT * FLIGHT / 2) / (k - 1);
    return { type: 'drag', path: [SLING, [x, y]] };
  },
  draw(g) {
    R.cover(BG);
    this.targets.forEach((t, i) => R.sprite(TARGET, t.x, t.y + Math.sin(R.t * 2 + i) * 3, 72));
    const p = this.pull ?? SLING;
    const band = (x) => { g.strokeStyle = '#ff6f91'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, SLING[1] - 6); g.lineTo(...p); g.stroke(); };
    g.lineCap = 'round'; R.sprite(FRAME, 180, 540, 94);
    band(212);
    if (!this.ball) R.sprite(BALL, p[0], p[1], 44);
    band(148);
    if (this.pull) {
      const [vx, vy] = this.velocity(this.pull);
      for (let i = 1; i < 14; i++) { const t = i * 0.055; g.fillStyle = `rgba(255,255,255,${1 - i / 15})`; g.beginPath(); g.arc(p[0] + vx * t, p[1] + vy * t + G * t * t / 2, 5 - i * 0.2, 0, 7); g.fill(); }
    }
    if (this.ball) {
      this.ball.trail.forEach(([x, y], i) => { g.fillStyle = `rgba(255,255,255,${i / 20})`; g.beginPath(); g.arc(x, y, 6 + i, 0, 7); g.fill(); });
      R.sprite(BALL, this.ball.x, this.ball.y, 44);
    }
  },
};
