// Tap the targets. Replace with the video's core mechanic; call R.action() per success.
window.Game = {
  stars: [],
  init() { for (let i = 0; i < 3; i++) this.spawn(); },
  spawn() {
    let x, y;
    do { x = 60 + Math.random() * 240; y = 140 + Math.random() * 400; } while (this.stars.some((s) => Math.hypot(s.x - x, s.y - y) < 95));
    this.stars.push({ x, y, age: 0 });
  },
  update(dt) { for (const s of this.stars) s.age += dt; },
  tap(x, y) {
    const i = this.stars.findIndex((s) => Math.hypot(s.x - x, s.y - y) < 52);
    if (i < 0) return R.sfx('miss');
    const [s] = this.stars.splice(i, 1);
    R.burst(s.x, s.y, '#ffe066'); R.sfx('good'); this.spawn(); R.action();
  },
  hint() { const s = this.stars[0]; return { type: 'tap', x: s.x, y: s.y }; },
  draw() {
    for (const s of this.stars) {
      const k = Math.min(1, s.age * 5), r = 36 * k * (1 + 0.05 * Math.sin(R.t * 4 + s.x));
      R.star(s.x, s.y + 5, r, '#b36b00', Math.sin(R.t * 2 + s.y) * 0.15);
      R.star(s.x, s.y, r, '#ffc93c', Math.sin(R.t * 2 + s.y) * 0.15);
    }
  },
};
