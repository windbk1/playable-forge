// aim template with the sprites cut from gameplay.mp4 (see crops.json).
const load = (src) => Object.assign(new Image(), { src });
const UFO = load('art/ufo.png'), PLANET = load('art/planet.png');
const sprite = (g, im, x, y, w) => g.drawImage(im, x - w / 2, y - w * im.height / im.width / 2, w, w * im.height / im.width);
const TARGETS = [[180, 190], [80, 230], [290, 250], [130, 130]];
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
        R.burst(t.x, t.y, '#ff5fa2', 20); R.shake(8); R.sfx('good'); this.ball = null;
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
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + 0.25 * Math.sin(R.t * 2 + i)})`; g.fillRect(R.left + (i * 137.5) % (R.right - R.left), 330 + (i * 61) % 130, 2.5, 2.5); }
    g.fillStyle = '#4a3f8f'; g.beginPath(); g.ellipse(180, 690, Math.max(420, R.right), 150, 0, 0, 7); g.fill(); g.fillRect(R.left, 660, R.right - R.left, Math.max(0, R.bottom - 660));
    g.fillStyle = '#3b3277'; [[60, 590, 26], [300, 600, 34], [250, 570, 12]].forEach(([x, y, r]) => { g.beginPath(); g.ellipse(x, y, r, r * 0.4, 0, 0, 7); g.fill(); });
    this.targets.forEach((t, i) => sprite(g, UFO, t.x, t.y + Math.sin(R.t * 2 + i) * 3, 80));
    const p = this.pull ?? SLING;
    const band = (x) => { g.strokeStyle = '#c9c4ff'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, SLING[1] - 6); g.lineTo(...p); g.stroke(); };
    g.lineCap = 'round'; g.strokeStyle = '#8d86d8'; g.lineWidth = 14;
    g.beginPath(); g.moveTo(180, 610); g.lineTo(180, 550); g.moveTo(148, 494); g.quadraticCurveTo(150, 550, 180, 552); g.quadraticCurveTo(210, 550, 212, 494); g.stroke();
    band(212);
    if (!this.ball) sprite(g, PLANET, p[0], p[1], 42);
    band(148);
    if (this.pull) {
      const [vx, vy] = this.velocity(this.pull);
      for (let i = 1; i < 14; i++) { const t = i * 0.055; g.fillStyle = `rgba(255,255,255,${1 - i / 15})`; g.beginPath(); g.arc(p[0] + vx * t, p[1] + vy * t + G * t * t / 2, 5 - i * 0.2, 0, 7); g.fill(); }
    }
    if (this.ball) {
      this.ball.trail.forEach(([x, y], i) => { g.fillStyle = `rgba(255,183,3,${i / 30})`; g.beginPath(); g.arc(x, y, 6 + i, 0, 7); g.fill(); });
      sprite(g, PLANET, this.ball.x, this.ball.y, 42);
    }
  },
};
