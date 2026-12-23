// Tap a car: it drives out if the way is free, otherwise it bumps and rolls back.
const load = (src) => Object.assign(new Image(), { src });
const CARS = [load('art/red.webp'), load('art/yellow.webp'), load('art/blue.webp'), load('art/purple.webp'), load('art/orange.webp')], BG = load('art/bg.webp');
const N = 6, CELL = 54, X0 = 180 - (N * CELL) / 2, Y0 = 170, COUNT = 8, LENGTH = 98;
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const inside = (c, r) => c >= 0 && r >= 0 && c < N && r < N;
const pick = (n) => Math.floor(Math.random() * n);
// A car covers its cell and the one behind it.
const cellsOf = ({ c, r, d }) => [[c, r], [c - DIRS[d][0], r - DIRS[d][1]]];
const center = ({ c, r, d }) => [X0 + (c + 0.5 - DIRS[d][0] / 2) * CELL, Y0 + (r + 0.5 - DIRS[d][1] / 2) * CELL];

window.Game = {
  cars: [],
  // Each new car can leave past the ones already parked, so the reverse order always solves the level.
  init() {
    do {
      this.cars = [];
      for (let i = 0; i < 400 && this.cars.length < COUNT; i++) {
        const car = { c: pick(N), r: pick(N), d: pick(4), art: this.cars.length % CARS.length, go: 0, v: 0, bump: 0, out: false };
        if (cellsOf(car).every(([c, r]) => inside(c, r) && !this.at(c, r)) && this.gap(car) === Infinity) this.cars.push(car);
      }
    } while (this.cars.length < COUNT || this.cars.filter((car) => this.gap(car) < Infinity).length < 3);
  },
  at(c, r) { return this.cars.find((car) => !car.out && cellsOf(car).some(([a, b]) => a === c && b === r)); },
  // Free cells ahead, Infinity when the way out is clear.
  gap(car) {
    const [dx, dy] = DIRS[car.d];
    for (let k = 1; inside(car.c + dx * k, car.r + dy * k); k++) if (this.at(car.c + dx * k, car.r + dy * k)) return k - 1;
    return Infinity;
  },
  tap(x, y) {
    const car = this.at(Math.floor((x - X0) / CELL), Math.floor((y - Y0) / CELL));
    if (!car || car.bump) return;
    const gap = this.gap(car);
    if (gap === Infinity) { car.out = true; R.sfx('good'); R.action(); }
    else { car.bump = 1; car.reach = gap * CELL + 9; R.sfx('miss'); R.shake(4); }
  },
  update(dt) {
    for (const car of this.cars) {
      if (car.out) { car.v += 1500 * dt; car.go += car.v * dt; }
      else if (car.bump) { car.bump = Math.max(0, car.bump - dt * 3); car.go = Math.sin(car.bump * Math.PI) * car.reach; }
    }
    this.cars = this.cars.filter((car) => car.go < 1000);
  },
  hint() {
    const car = this.cars.find((k) => !k.out && this.gap(k) === Infinity);
    if (!car) return null;
    const [x, y] = center(car);
    return { type: 'tap', x, y };
  },
  draw(g) {
    R.cover(BG);
    R.box(X0 - 12, Y0 - 12, N * CELL + 24, N * CELL + 24, 24, '#6b7690', 8);
    g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 2; g.setLineDash([8, 8]); g.beginPath();
    for (let i = 1; i < N; i++) { g.moveTo(X0 + i * CELL, Y0); g.lineTo(X0 + i * CELL, Y0 + N * CELL); g.moveTo(X0, Y0 + i * CELL); g.lineTo(X0 + N * CELL, Y0 + i * CELL); }
    g.stroke(); g.setLineDash([]);
    for (const car of this.cars) {
      const im = CARS[car.art], [x, y] = center(car), [dx, dy] = DIRS[car.d];
      g.save(); g.translate(x + dx * car.go, y + dy * car.go); g.rotate(car.d * Math.PI / 2);
      g.fillStyle = 'rgba(20,25,50,.25)'; g.beginPath(); g.roundRect(-22, -LENGTH / 2 + 5, 46, LENGTH, 14); g.fill();
      R.sprite(im, 0, 0, LENGTH * im.width / im.height);
      g.strokeStyle = 'rgba(30,30,60,.45)'; g.fillStyle = '#ffffff'; g.lineWidth = 3; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(0, -13); g.lineTo(10, 1); g.lineTo(4, 1); g.lineTo(4, 13); g.lineTo(-4, 13); g.lineTo(-4, 1); g.lineTo(-10, 1); g.closePath(); g.stroke(); g.fill();
      g.restore();
    }
  },
};
