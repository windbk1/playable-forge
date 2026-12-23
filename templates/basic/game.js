// Replace this file with the video's core mechanic. Call R.action() per successful action.
window.Game = {
  stars: [],
  init() { for (let i = 0; i < 3; i++) this.spawn(); },
  spawn() { this.stars.push({ x: R.w * (0.15 + Math.random() * 0.7), y: R.h * (0.2 + Math.random() * 0.5), r: 34, pop: 0 }); },
  update(dt) { for (const s of this.stars) s.pop = Math.max(0, s.pop - dt * 4); },
  tap(x, y) {
    const i = this.stars.findIndex((s) => Math.hypot(s.x - x, s.y - y) < s.r * 1.4);
    if (i < 0) return;
    this.stars.splice(i, 1); this.spawn(); R.action();
  },
  draw(g) {
    R.text(`${R.actions} / ${R.spec.winAfterActions}`, R.w / 2, 60, 32);
    for (const s of this.stars) {
      g.font = `${s.r * 2}px sans-serif`; g.textAlign = 'center'; g.fillText('⭐', s.x, s.y + s.r * 0.7);
    }
    if (R.tutorial) { R.text(R.spec.tutorial, R.w / 2, R.h * 0.85, 28); R.hand(this.stars[0].x, this.stars[0].y); }
  },
};
