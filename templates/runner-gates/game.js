// Steer the crowd through the better gate, then beat the enemy crowd. Edit GATES: [left, right] per row.
const load = (src) => Object.assign(new Image(), { src });
const BLUE = load('art/blue.webp'), RED = load('art/red.webp'), BG = load('art/bg.webp');
const GATES = [['+10', '-5'], ['-8', 'x2'], ['+15', '+5'], ['÷2', 'x2'], ['x2', '-20']];
const ENEMY = 60, SPEED = 9, FIRST = 12, STEP = 13, BOSS = FIRST + GATES.length * STEP + 2;
const HORIZON = 170, FLOOR = 520;
// Road space (x in -1..1, z units ahead of the player) to stage space.
const project = (x, z) => { const k = 6 / (6 + z); return [180 + x * 165 * k, HORIZON + (FLOOR - HORIZON) * k, k]; };
const apply = (n, op) => Math.max(1, Math.round({ '+': n + +op.slice(1), '-': n - op.slice(1), x: n * op.slice(1), '÷': n / op.slice(1) }[op[0]]));
const SPOTS = Array.from({ length: 60 }, (_, i) => { const r = Math.sqrt(i) * 7, a = i * 2.4; return [Math.cos(a) * r, Math.sin(a) * r * 0.45]; });

window.Game = {
  z: 0, x: 0, target: 0, count: 5, next: 0, pop: 0, foe: ENEMY, fighting: false,
  init() {},
  steer(x) { this.target = Math.max(-0.7, Math.min(0.7, (x - 180) / 165)); },
  down(x) { this.steer(x); },
  move(x) { this.steer(x); },
  best(i) { const [l, r] = GATES[i]; return apply(this.count, l) > apply(this.count, r) ? 0 : 1; },
  update(dt) {
    this.x += (this.target - this.x) * Math.min(1, dt * 10); this.pop = Math.max(0, this.pop - dt * 3);
    if (this.fighting) {
      const hit = Math.max(1, Math.round(60 * dt));
      this.foe -= hit; this.count -= Math.min(this.count, hit); R.shake(3);
      R.burst(160 + Math.random() * 40, 420, Math.random() < 0.5 ? '#3aa0ff' : '#ff4d4d', 2);
      if (this.foe <= 0) { R.sfx('good'); R.action(); if (!R.ended) R.end(true); } else if (this.count <= 0) R.end(false);
      return;
    }
    this.z += SPEED * dt;
    if (this.next < GATES.length && this.z >= FIRST + this.next * STEP) {
      const side = this.x < 0 ? 0 : 1, good = side === this.best(this.next), op = GATES[this.next][side];
      this.count = apply(this.count, op); this.pop = 1; this.next++;
      R.burst(180 + this.x * 165, 470, good ? '#7dffa0' : '#ff6b6b', 16); R.sfx(good ? 'good' : 'miss');
      if (good) R.action(); else R.tutorial = false;
    }
    if (this.z >= BOSS) this.fighting = true;
  },
  hint() {
    if (this.next >= GATES.length) return null;
    const to = 180 + (this.best(this.next) ? 0.5 : -0.5) * 165;
    return { type: 'drag', path: [[180 + this.target * 165, 560], [to, 560]] };
  },
  crowd(g, x, y, n, art, color, k) {
    SPOTS.slice(0, Math.min(n, SPOTS.length)).map((s, i) => [...s, i]).sort((a, b) => a[1] - b[1]).forEach(([dx, dy, i]) => {
      R.sprite(art, x + dx * k, y + dy * k - (19 + Math.abs(Math.sin(R.t * 10 + i)) * 4) * k, 29 * k);
    });
    const label = String(n), w = 24 + label.length * 13;
    g.fillStyle = color; g.beginPath(); g.roundRect(x - w / 2, y - 98 * k - 14, w, 30, 15); g.fill();
    R.text(label, x, y - 98 * k + 2, 22 * (1 + 0.4 * Math.sin(this.pop * Math.PI)), '#fff');
  },
  draw(g) {
    const quad = (x1, x2, z1, z2, color) => {
      const a = project(x1, z1), b = project(x2, z1), c = project(x2, z2), d = project(x1, z2);
      g.fillStyle = color; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.fill();
    };
    R.cover(BG, HORIZON + 20);
    const grass = g.createLinearGradient(0, HORIZON, 0, R.bottom);
    grass.addColorStop(0, '#a5e04a'); grass.addColorStop(1, '#5fc23a');
    g.fillStyle = grass; g.fillRect(R.left - 9, HORIZON + 22, R.right - R.left + 18, R.bottom - HORIZON);
    quad(-1.12, 1.12, -4, 70, '#ffffff'); quad(-1.04, 1.04, -4, 70, '#ffdca8');
    for (let i = 0; i < 16; i++) { const z = i * 5 - (this.z % 5) - 4; quad(-0.02, 0.02, z, z + 2, '#ffffff'); }
    if (!this.fighting) { const dz = BOSS - this.z + 3; if (dz < 45) { const [x, y, k] = project(0, dz); this.crowd(g, x, y, this.foe, RED, '#ff4d4d', k * 1.3); } }
    else this.crowd(g, 180, 400, Math.max(0, this.foe), RED, '#ff4d4d', 1);
    for (let i = GATES.length - 1; i >= this.next; i--) {
      const dz = FIRST + i * STEP - this.z;
      if (dz > 45) continue;
      GATES[i].forEach((op, s) => {
        const [x, y, k] = project(s ? 0.5 : -0.5, dz), good = op[0] === '+' || op[0] === 'x', w = 150 * k, h = 110 * k;
        g.fillStyle = good ? 'rgba(40,170,255,.8)' : 'rgba(255,90,120,.8)'; g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, 10 * k); g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = 5 * k; g.stroke(); R.text(op, x, y - h / 2, 46 * k, '#fff');
      });
    }
    if (this.count > 0) this.crowd(g, 180 + this.x * 165, 500, this.count, BLUE, '#3a8dff', 1);
  },
};
