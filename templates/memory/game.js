// Cards show their face for a moment, then the player flips two at a time to find pairs.
const load = (src) => Object.assign(new Image(), { src });
const FACES = [load('art/cat.webp'), load('art/fox.webp'), load('art/panda.webp'), load('art/penguin.webp'), load('art/pig.webp'), load('art/bear.webp')], BG = load('art/bg.webp');
const TINT = ['#ffe0b8', '#ffd3bd', '#d8f0c8', '#cfeaff', '#ffd6e4', '#ffeaa8'];
const COLS = 3, W = 96, H = 108, STEP_X = 108, STEP_Y = 122, Y0 = 158, PEEK = 1.6;
const pos = (i) => [180 + (i % COLS - (COLS - 1) / 2) * STEP_X, Y0 + Math.floor(i / COLS) * STEP_Y];

window.Game = {
  cards: [], open: [], wait: PEEK,
  init() {
    const deck = FACES.flatMap((_, i) => [i, i]);
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    this.cards = deck.map((face) => ({ face, up: true, turn: 1, done: false, pop: 0 }));
  },
  tap(x, y) {
    const i = this.cards.findIndex((_, k) => { const [cx, cy] = pos(k); return Math.abs(x - cx) < STEP_X / 2 && Math.abs(y - cy) < STEP_Y / 2; });
    if (this.wait || i < 0 || this.cards[i].up) return;
    this.cards[i].up = true; this.open.push(i); R.sfx('pick');
    if (this.open.length === 2) this.wait = 0.55;
  },
  update(dt) {
    for (const c of this.cards) {
      c.turn += Math.sign((c.up ? 1 : 0) - c.turn) * Math.min(Math.abs((c.up ? 1 : 0) - c.turn), dt * 5);
      c.pop = Math.max(0, c.pop - dt * 3);
    }
    if (!this.wait || (this.wait = Math.max(0, this.wait - dt))) return;
    if (!this.open.length) { for (const c of this.cards) c.up = false; return; }
    const pair = this.open.map((i) => this.cards[i]), match = pair[0].face === pair[1].face;
    if (match) { for (const i of this.open) R.burst(...pos(i), '#ffd23f', 12); for (const c of pair) { c.done = true; c.pop = 1; } }
    else for (const c of pair) c.up = false;
    this.open = []; R.sfx(match ? 'good' : 'miss');
    if (match) R.action();
  },
  hint() {
    if (this.wait) return null;
    const i = this.open.length ? this.cards.findIndex((c, k) => k !== this.open[0] && c.face === this.cards[this.open[0]].face) : this.cards.findIndex((c) => !c.up);
    if (i < 0) return null;
    const [x, y] = pos(i);
    return { type: 'tap', x, y };
  },
  draw(g) {
    R.cover(BG);
    this.cards.forEach((c, i) => {
      const [x, y] = pos(i), front = c.turn > 0.5, k = 1 + 0.12 * Math.sin(c.pop * Math.PI);
      g.save(); g.translate(x, y); g.scale(Math.max(0.04, Math.abs(c.turn * 2 - 1)) * k, k);
      R.box(-W / 2, -H / 2, W, H, 20, front ? '#ffffff' : '#8f6bff', 6);
      if (front) {
        g.fillStyle = TINT[c.face]; g.beginPath(); g.roundRect(-W / 2 + 7, -H / 2 + 7, W - 14, H - 14, 14); g.fill();
        const im = FACES[c.face]; R.sprite(im, 0, 0, 72 * Math.min(1, im.width / im.height));
      } else {
        g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 3; g.beginPath(); g.roundRect(-W / 2 + 9, -H / 2 + 12, W - 18, H - 22, 12); g.stroke();
        R.star(0, 2, 19, '#ffd23f');
      }
      g.restore();
    });
  },
};
