// Gameplay logic: one "run" from the start of the mission to the third obstacle hit.
import { WIDTH, HEIGHT, MAX_HITS, CHARACTERS, BASE_TO_UP, FOOD_TYPES, TRASH_TYPES, levelOf } from './config.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function createRun(characterKey) {
  const c = CHARACTERS[characterKey];
  return {
    key: characterKey,
    x: WIDTH / 2,
    y: HEIGHT - 92,
    speed: c.speed * 60,
    size: c.size,
    facing: 0, // 0 = up, -1 = left, 1 = right
    score: 0,
    healthyCaught: 0,
    obstaclesHit: 0,
    itemsSpawned: 0,
    itemsMissed: 0,
    items: [],
    popups: [],
    spawnTimer: 0,
    difficultyT: 0,
    flash: 0,
    over: false,
  };
}

function spawnItem(run) {
  const speed = 120 + run.difficultyT * 7 + rand(-18, 28);
  const x = rand(42, WIDTH - 42);
  const size = rand(38, 54);
  // Pollution pressure rises every level: 42%, 50%, 58% ... capped at 82%.
  const obstacleChance = Math.min(0.82, 0.42 + (levelOf(run.difficultyT) - 1) * 0.08);
  const isFood = Math.random() >= obstacleChance;
  run.items.push({
    kind: isFood ? 'food' : 'trash',
    data: isFood ? pick(FOOD_TYPES) : pick(TRASH_TYPES),
    x,
    y: -size,
    speed: isFood ? speed : speed * 1.08,
    size,
  });
  run.itemsSpawned++;
}

const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/**
 * Advance the run by dt seconds.
 * keys: { left, right }   events: { onFood, onHit, onEnd }
 */
export function update(run, dt, keys, events = {}) {
  if (run.over) return;
  const { left, right } = keys;
  const move = (right ? 1 : 0) - (left ? 1 : 0);
  run.facing = left && !right ? -1 : right && !left ? 1 : 0;

  run.x += move * run.speed * dt;
  run.x = Math.max(run.size * 0.4, Math.min(WIDTH - run.size * 0.4, run.x));

  run.difficultyT += dt;
  run.spawnTimer -= dt;
  const spawnInterval = Math.max(0.2, 0.95 - run.difficultyT * 0.025);
  if (run.spawnTimer <= 0) {
    const count = run.difficultyT >= 12 && Math.random() < Math.min(0.3, run.difficultyT / 90) ? 2 : 1;
    for (let i = 0; i < count; i++) spawnItem(run);
    run.spawnTimer = spawnInterval;
  }

  // Hitbox is slightly smaller than the artwork, so collisions feel fair.
  const pw = Math.trunc(run.size * 0.55);
  const ph = Math.trunc(run.size * 0.45);
  const player = { x: run.x - pw / 2, y: run.y - ph / 2, w: pw, h: ph };

  for (const item of [...run.items]) {
    item.y += item.speed * dt;
    const r = item.size * 0.38;
    if (overlaps({ x: item.x - r, y: item.y - r, w: r * 2, h: r * 2 }, player)) {
      run.items.splice(run.items.indexOf(item), 1);
      if (item.kind === 'food') {
        run.score += item.data.points;
        run.healthyCaught++;
        run.popups.push({ x: item.x, y: item.y, text: `+${item.data.points}`, good: true, life: 0.8 });
        events.onFood?.(item);
      } else {
        run.obstaclesHit++;
        run.flash = 0.25;
        run.popups.push({ x: item.x, y: item.y, text: item.data.name, good: false, life: 0.9 });
        events.onHit?.(item);
        if (run.obstaclesHit >= MAX_HITS) {
          run.over = true;
          run.flash = 0;
          events.onEnd?.(run);
          return;
        }
      }
      continue;
    }
    if (item.y > HEIGHT + 60) {
      run.items.splice(run.items.indexOf(item), 1);
      run.itemsMissed++;
    }
  }

  for (const p of run.popups) { p.life -= dt; p.y -= 40 * dt; }
  run.popups = run.popups.filter((p) => p.life > 0);
  if (run.flash > 0) run.flash -= dt;
}

export function render(ctx, run, t) {
  for (const item of run.items) item.data.draw(ctx, item.x, item.y, item.size, t);

  // soft shadow on the sand under the player
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(run.x, HEIGHT - 38, run.size * 0.4, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Player: default faces UP; turns left/right only while the key is held.
  let rotation = BASE_TO_UP[run.key] ?? 0;
  if (run.facing === -1) rotation += 90;
  else if (run.facing === 1) rotation -= 90;
  ctx.save();
  ctx.translate(run.x, run.y);
  ctx.rotate((-rotation * Math.PI) / 180);
  CHARACTERS[run.key].draw(ctx, 0, 0, run.size, t);
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.font = '600 15px "IBM Plex Sans", "Segoe UI", sans-serif';
  for (const p of run.popups) {
    ctx.globalAlpha = Math.min(1, p.life * 2);
    ctx.fillStyle = p.good ? '#e6f4ea' : '#ffb4ab';
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;

  if (run.flash > 0) {
    ctx.fillStyle = `rgba(180,30,30,${(0.3 * Math.max(0, run.flash / 0.25)).toFixed(3)})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
}
