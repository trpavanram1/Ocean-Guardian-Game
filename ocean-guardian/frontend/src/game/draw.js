// Canvas artwork for Ocean Guardian.
// Ported from the Pygame version (draw_turtle, draw_shark, ... draw_trash_net)
// so every character, food and trash item keeps the same shapes and colours.

export const DEEP = [4, 38, 59];
export const SHALLOW = [31, 166, 176];
const BLACK = [10, 10, 12];
const WHITE = [255, 255, 255];

const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const adj = (c, d) => c.map((v) => Math.max(0, Math.min(255, v + d)));

function ellipse(ctx, cx, cy, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(rx, 0.5), Math.max(ry, 0.5), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** shaded_ellipse() from the Python file, rendered with a soft radial light instead of flat blobs. */
export function shadedEllipse(ctx, cx, cy, rx, ry, base, angle = 0) {
  rx = Math.max(Math.trunc(rx), 1);
  ry = Math.max(Math.trunc(ry), 1);
  ctx.save();
  ctx.translate(cx, cy);
  if (angle) ctx.rotate((-angle * Math.PI) / 180); // pygame rotates counter-clockwise
  const g = ctx.createRadialGradient(-rx * 0.35, -ry * 0.45, 0, 0, 0, Math.max(rx, ry) * 1.15);
  g.addColorStop(0, rgb(adj(base, 50)));
  g.addColorStop(0.45, rgb(base));
  g.addColorStop(1, rgb(adj(base, -60)));
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = rgb(adj(base, -70), 0.55);
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function dot(ctx, x, y, r, c) {
  ellipse(ctx, x, y, r, r, rgb(c));
}

function poly(ctx, pts, fill, strokeW = 0, stroke = null) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (strokeW) { ctx.lineWidth = strokeW; ctx.strokeStyle = stroke; ctx.stroke(); }
}

/** pygame.draw.arc: arc of the ellipse inside rect (x,y,w,h), angles counter-clockwise. */
function arc(ctx, x, y, w, h, a0, a1, c, width) {
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, -a1, -a0);
  ctx.strokeStyle = rgb(c);
  ctx.lineWidth = width;
  ctx.stroke();
}

function lines(ctx, pts, c, width) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = c;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r, fill, strokeW = 0, stroke = null) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (strokeW) { ctx.lineWidth = strokeW; ctx.strokeStyle = stroke; ctx.stroke(); }
}

// ---------------------------------------------------------------- characters

export function drawTurtle(ctx, x, y, s, t = 0) {
  const wob = Math.sin(t * 4) * s * 0.05;
  shadedEllipse(ctx, x, y, s * 0.55, s * 0.42, [60, 150, 90]);
  for (const i of [-1, 0, 1]) arc(ctx, x - s * 0.45, y - s * 0.32 + i * s * 0.22, s * 0.9, s * 0.32, 0.2, 2.9, [35, 105, 65], 2);
  shadedEllipse(ctx, x - s * 0.62, y + wob, s * 0.22, s * 0.16, [70, 165, 100]);
  dot(ctx, x - s * 0.72, y - s * 0.03 + wob, 2, BLACK);
  for (const [fx, fy] of [[-0.2, 0.42], [0.2, 0.42], [-0.2, -0.42], [0.2, -0.42]])
    shadedEllipse(ctx, x + s * fx, y + s * fy + wob * 0.6, s * 0.16, s * 0.09, [55, 140, 85]);
}

export function drawShark(ctx, x, y, s, t = 0) {
  const wob = Math.sin(t * 5) * s * 0.04;
  shadedEllipse(ctx, x, y, s * 0.62, s * 0.24, [120, 130, 138]);
  poly(ctx, [[x - s * 0.05, y - s * 0.22], [x + s * 0.1, y - s * 0.46], [x + s * 0.22, y - s * 0.18]], rgb([90, 100, 110]));
  poly(ctx, [[x - s * 0.55, y], [x - s * 0.78, y - s * 0.22 + wob], [x - s * 0.78, y + s * 0.22 + wob]], rgb([90, 100, 110]));
  dot(ctx, x + s * 0.4, y - s * 0.03, 2, BLACK);
  arc(ctx, x + s * 0.1, y - s * 0.05, s * 0.35, s * 0.2, 3.4, 5.8, [60, 68, 76], 2);
}

export function drawReefShark(ctx, x, y, s, t = 0) {
  const wob = Math.sin(t * 5) * s * 0.04;
  shadedEllipse(ctx, x, y, s * 0.6, s * 0.24, [160, 140, 110]);
  shadedEllipse(ctx, x - s * 0.05, y + s * 0.1, s * 0.5, s * 0.12, [225, 220, 205]);
  poly(ctx, [[x - s * 0.03, y - s * 0.2], [x + s * 0.08, y - s * 0.44], [x + s * 0.2, y - s * 0.17]], rgb([140, 120, 95]));
  for (const tip of [-0.6, -0.72])
    poly(ctx, [[x + s * (tip + 0.14), y - s * 0.06], [x + s * tip, y - s * 0.18 + wob], [x + s * (tip + 0.14), y - s * 0.02]], rgb([30, 32, 34]));
  poly(ctx, [[x - s * 0.5, y], [x - s * 0.72, y - s * 0.2 + wob], [x - s * 0.72, y + s * 0.2 + wob]], rgb([140, 120, 95]));
  dot(ctx, x + s * 0.38, y - s * 0.02, 2, BLACK);
}

export function drawClownfish(ctx, x, y, s, t = 0) {
  const wob = Math.sin(t * 6) * s * 0.06;
  shadedEllipse(ctx, x, y, s * 0.5, s * 0.36, [255, 130, 40]);
  for (const off of [-0.28, 0.0, 0.32]) {
    const w = Math.trunc(s * 0.09), h = Math.trunc(s * 0.72);
    ctx.beginPath();
    ctx.ellipse(x + s * off, y, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fillStyle = rgb(WHITE);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = rgb([30, 30, 30]);
    ctx.stroke();
  }
  poly(ctx, [[x - s * 0.5, y], [x - s * 0.75, y - s * 0.2 + wob], [x - s * 0.75, y + s * 0.2 + wob]], rgb([230, 100, 20]));
  poly(ctx, [[x + s * 0.05, y - s * 0.34], [x + s * 0.2, y - s * 0.52 + wob], [x + s * 0.28, y - s * 0.3]], rgb([255, 150, 60]));
  dot(ctx, x + s * 0.34, y - s * 0.06, 2, BLACK);
}

export function drawDiver(ctx, x, y, s, t = 0) {
  const kick = Math.sin(t * 6) * s * 0.08;
  shadedEllipse(ctx, x, y + s * 0.12, s * 0.28, s * 0.38, [35, 60, 95]);
  dot(ctx, x, y - s * 0.32, Math.trunc(s * 0.2), [245, 210, 175]);
  ctx.beginPath();
  ctx.arc(x, y - s * 0.32, Math.trunc(s * 0.22), 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = rgb([30, 60, 100]);
  ctx.stroke();
  shadedEllipse(ctx, x - s * 0.34, y + s * 0.42 + kick, s * 0.14, s * 0.22, [255, 170, 40], 20);
  shadedEllipse(ctx, x + s * 0.34, y + s * 0.42 - kick, s * 0.14, s * 0.22, [255, 170, 40], -20);
  roundRect(ctx, Math.trunc(x - s * 0.12), Math.trunc(y - s * 0.05), Math.trunc(s * 0.24), Math.trunc(s * 0.32), 4, rgb([60, 90, 130]));
}

// ---------------------------------------------------------------- food

export function drawFoodFish(ctx, x, y, s) {
  shadedEllipse(ctx, x, y, s * 0.5, s * 0.32, [60, 215, 115]);
  poly(ctx, [[x - s * 0.45, y], [x - s * 0.68, y - s * 0.2], [x - s * 0.68, y + s * 0.2]], rgb([35, 165, 80]));
  dot(ctx, x + s * 0.3, y - s * 0.04, Math.max(1, Math.trunc(s * 0.05)), BLACK);
  dot(ctx, x + s * 0.31, y - s * 0.05, Math.max(1, Math.trunc(s * 0.02)), WHITE);
}

export function drawFoodShrimp(ctx, x, y, s) {
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const ang = -0.6 + i * 0.18;
    pts.push([x + Math.cos(ang) * s * 0.42, y + Math.sin(ang) * s * 0.42 - s * 0.1]);
  }
  lines(ctx, pts, rgb([65, 215, 120]), Math.max(3, Math.trunc(s * 0.16)));
  dot(ctx, pts[0][0], pts[0][1], s * 0.1, [110, 240, 160]);
  dot(ctx, pts[0][0] + 1, pts[0][1] - 1, Math.max(1, Math.trunc(s * 0.03)), BLACK);
}

export function drawFoodKelp(ctx, x, y, s, t) {
  const pts = Array.from({ length: 7 }, (_, i) => [x + Math.sin(i * 0.9 + t * 3) * s * 0.18, y - s * 0.5 + i * s * 0.16]);
  lines(ctx, pts, rgb([45, 195, 100]), Math.max(3, Math.trunc(s * 0.14)));
  lines(ctx, pts.map(([px, py]) => [px + 2, py]), rgb([110, 240, 155]), Math.max(1, Math.trunc(s * 0.06)));
}

export function drawFoodStar(ctx, x, y, s) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? s * 0.42 : s * 0.18;
    pts.push([x + Math.cos(ang) * r, y + Math.sin(ang) * r]);
  }
  poly(ctx, pts, rgb([65, 220, 125]), 2, rgb([30, 165, 75]));
}

// ---------------------------------------------------------------- trash

export function drawTrashBottle(ctx, x, y, s) {
  const bw = Math.trunc(s * 0.42), bh = Math.trunc(s * 0.72);
  roundRect(ctx, x - bw / 2, y - bh / 2, bw, bh, 6, rgb([240, 65, 75], 0.86), 2, rgb([185, 30, 45]));
  const nk = Math.trunc(s * 0.16);
  ctx.fillStyle = rgb([235, 60, 70]);
  ctx.fillRect(x - nk / 2, y - s * 0.42 - nk / 2, nk, nk);
  ctx.fillStyle = rgb([150, 20, 30]);
  ctx.fillRect(x - s * 0.1, y - s * 0.5 - s * 0.05, Math.trunc(s * 0.2), Math.trunc(s * 0.1));
  const lw = Math.trunc(s * 0.34), lh = Math.trunc(s * 0.2);
  ctx.fillStyle = rgb([255, 190, 195]);
  ctx.fillRect(x - lw / 2, y + s * 0.02 - lh / 2, lw, lh);
  lines(ctx, [[x - lw / 2 + 2, y + s * 0.02], [x + lw / 2 - 2, y + s * 0.02]], rgb([210, 40, 50]), 2);
}

export function drawTrashBag(ctx, x, y, s, t) {
  const wob = Math.sin(t * 3) * s * 0.1;
  const pts = [];
  for (let i = 0; i < 9; i++) {
    const ang = (i / 8) * Math.PI;
    const r = s * 0.42 + Math.sin(t * 4 + i) * s * 0.05;
    pts.push([x - s * 0.42 + i * ((s * 0.84) / 8), y - Math.sin(ang) * r * 0.7 + wob]);
  }
  pts.push([x + s * 0.42, y + s * 0.4], [x - s * 0.42, y + s * 0.4]);
  poly(ctx, pts, rgb([245, 65, 80], 0.76), 2, rgb([200, 35, 50], 0.94));
}

export function drawTrashCan(ctx, x, y, s) {
  shadedEllipse(ctx, x, y, s * 0.22, s * 0.3, [235, 55, 65]);
  ellipse(ctx, x, y - s * 0.28, Math.trunc(s * 0.42) / 2, Math.trunc(s * 0.08) / 2, rgb([185, 30, 40]));
  lines(ctx, [[x, y - s * 0.24], [x, y + s * 0.24]], rgb([150, 20, 30]), 2);
}

export function drawTrashNet(ctx, x, y, s) {
  for (let i = 0; i < 3; i++) {
    const cx = x - s * 0.3 + i * s * 0.3;
    dot(ctx, cx, y, Math.trunc(s * 0.22), [235, 50, 65]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgb([255, 80, 95]);
    ctx.stroke();
    dot(ctx, cx, y, Math.trunc(s * 0.14), DEEP);
    ctx.strokeStyle = rgb([200, 35, 50]);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- background

// Fixed scenery generated once so it does not jump between frames.
const rnd = (() => { let x = 7; return () => ((x = (x * 16807) % 2147483647) / 2147483647); })();
const REEF = Array.from({ length: 140 }, (_, i) => ({ x: i * 21 - 10, h: 30 + rnd() * 70 }));
const ROCKS = Array.from({ length: 18 }, () => ({ x: rnd(), w: 18 + rnd() * 30, h: 8 + rnd() * 12 }));
const WEEDS = [0.01, 0.035, 0.06, 0.3, 0.32, 0.7, 0.725, 0.94, 0.965, 0.99].map((x) => ({ x, h: 70 + rnd() * 90, ph: rnd() * 6 }));
const RAYS = Array.from({ length: 12 }, (_, i) => ({ x: i / 12 + rnd() * 0.05, w: 30 + rnd() * 60, ph: rnd() * 6 }));
let clock = 0;

export function newBubble(w, h) {
  return { x: Math.random() * w, y: Math.random() * h, r: 0.6 + Math.random() * 1.6, speed: 6 + Math.random() * 14, drift: Math.random() * 6 };
}

export function drawBackground(ctx, w, h, particles, dt) {
  clock += dt;
  const t = clock;
  const floor = h - 58;

  // water column: brighter near the surface, dark in the depths
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#2b8fa3');
  g.addColorStop(0.35, '#16697f');
  g.addColorStop(0.75, '#0b4357');
  g.addColorStop(1, '#072f3e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // surface shimmer
  ctx.strokeStyle = 'rgba(220,245,250,0.10)';
  ctx.lineWidth = 1.2;
  for (let row = 0; row < 4; row++) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 10) {
      const y = 8 + row * 11 + Math.sin(x / 34 + t * 1.3 + row) * 3 + Math.sin(x / 13 - t * 0.9) * 1.2;
      x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  }

  // light shafts from the surface
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const r of RAYS) {
    const sway = Math.sin(t * 0.25 + r.ph) * 25;
    const rx = r.x * w;
    const lg = ctx.createLinearGradient(0, 0, 0, h * 0.8);
    lg.addColorStop(0, 'rgba(200,240,245,0.16)');
    lg.addColorStop(1, 'rgba(200,240,245,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(rx + sway, 0);
    ctx.lineTo(rx + r.w + sway, 0);
    ctx.lineTo(rx + r.w * 2.4 + sway * 2, h * 0.8);
    ctx.lineTo(rx + r.w * 0.6 + sway * 2, h * 0.8);
    ctx.fill();
  }
  ctx.restore();

  // distant reef silhouette
  ctx.fillStyle = 'rgba(4,36,48,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, floor);
  for (const p of REEF) if (p.x < w + 30) ctx.quadraticCurveTo(p.x + 10, floor - p.h, p.x + 21, floor - p.h * 0.4);
  ctx.lineTo(w, floor);
  ctx.closePath();
  ctx.fill();

  // sand floor
  const sg = ctx.createLinearGradient(0, floor - 10, 0, h);
  sg.addColorStop(0, '#9c8a66');
  sg.addColorStop(0.25, '#7f6f51');
  sg.addColorStop(1, '#4b4232');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 20) ctx.lineTo(x, floor + Math.sin(x / 70) * 4 + Math.sin(x / 23) * 1.5);
  ctx.lineTo(w, h);
  ctx.fill();
  // light pattern on the sand
  ctx.strokeStyle = 'rgba(255,240,200,0.10)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    const y = floor + 10 + i * 6;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 12) {
      const yy = y + Math.sin(x / 18 + i * 1.7 + t * 0.6) * 1.6;
      x ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
    }
    ctx.stroke();
  }
  for (const rock of ROCKS) {
    const r = { ...rock, x: rock.x * w };
    const rg = ctx.createRadialGradient(r.x - r.w * 0.3, floor + 6 - r.h, 1, r.x, floor + 6, r.w);
    rg.addColorStop(0, '#6c6a60');
    rg.addColorStop(1, '#2f2e29');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.ellipse(r.x, floor + 8, r.w / 2, r.h, 0, Math.PI, 0);
    ctx.fill();
  }

  // swaying seaweed at the edges
  for (const weed of WEEDS) {
    const wd = { ...weed, x: weed.x * w };
    ctx.beginPath();
    const base = floor + 10;
    ctx.moveTo(wd.x, base);
    for (let k = 1; k <= 8; k++) {
      const yy = base - (wd.h * k) / 8;
      ctx.lineTo(wd.x + Math.sin(t * 1.1 + wd.ph + k * 0.5) * k * 1.6, yy);
    }
    ctx.strokeStyle = 'rgba(48,96,52,0.9)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  // marine snow: fine drifting particles
  ctx.fillStyle = 'rgba(225,240,240,0.35)';
  for (const p of particles) {
    p.y -= p.speed * dt;
    p.x += Math.sin(t * 0.5 + p.drift) * 4 * dt;
    if (p.y < -5) { p.y = h + 5; p.x = Math.random() * w; }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // depth vignette
  const v = ctx.createRadialGradient(w / 2, h * 0.35, h * 0.25, w / 2, h * 0.5, h * 0.8);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,12,18,0.45)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
}
