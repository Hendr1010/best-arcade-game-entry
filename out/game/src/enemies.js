// Enemies: three kinds, each with a readable shape and a readable threat.
//  - meteor: falls straight, fast, red rock — the basic threat.
//  - seeker: curves toward the player, purple eye — the hunter.
//  - splitter: big orange rock that breaks into two small meteors when shot.
//  - mini: a small fast meteor born from a splitter.
import { CONFIG } from './config.js';
import { range } from './random.js';

export function spawnMeteor(rng, speed, y = -30) {
  return {
    kind: 'meteor',
    x: range(rng, 40, CONFIG.width - 40),
    y,
    vx: range(rng, -30, 30),
    vy: range(rng, speed * 0.85, speed * 1.2),
    radius: range(rng, 16, 26),
    hp: 1,
    spin: range(rng, -1.5, 1.5),
    angle: range(rng, 0, 6.28),
    nearMissed: false,
    dead: false,
  };
}

export function spawnSeeker(rng, speed) {
  return {
    kind: 'seeker',
    x: range(rng, 60, CONFIG.width - 60),
    y: -30,
    vx: 0,
    vy: range(rng, speed * 0.6, speed * 0.8),
    radius: 18,
    hp: 2,
    spin: 0,
    angle: 0,
    nearMissed: false,
    dead: false,
  };
}

export function spawnSplitter(rng, speed) {
  return {
    kind: 'splitter',
    x: range(rng, 80, CONFIG.width - 80),
    y: -36,
    vx: range(rng, -40, 40),
    vy: range(rng, speed * 0.7, speed * 0.9),
    radius: 30,
    hp: 3,
    spin: range(rng, -0.8, 0.8),
    angle: range(rng, 0, 6.28),
    nearMissed: false,
    dead: false,
  };
}

export function spawnMini(rng, x, y, speed) {
  return {
    kind: 'mini',
    x,
    y,
    vx: range(rng, -120, 120),
    vy: range(rng, speed * 0.9, speed * 1.3),
    radius: 11,
    hp: 1,
    spin: range(rng, -2, 2),
    angle: range(rng, 0, 6.28),
    nearMissed: false,
    dead: false,
  };
}

// Move enemies, steer seekers, and report what happened this step.
// Returns events: { hits, nearMisses, splits } — the caller turns them into
// score, damage, particles and sound.
export function stepEnemies(enemies, player, dt, rng, speed) {
  const events = { hits: [], nearMisses: [], splits: [] };
  for (const e of enemies) {
    if (e.kind === 'seeker') {
      const dx = player.x - e.x;
      const dy = player.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      e.vx += (dx / d) * 260 * dt;
      e.vy += (dy / d) * 120 * dt;
      const sp = Math.hypot(e.vx, e.vy);
      const cap = CONFIG.seekerSpeed + 60;
      if (sp > cap) {
        e.vx = (e.vx / sp) * cap;
        e.vy = (e.vy / sp) * cap;
      }
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.angle += e.spin * dt;
    if (e.y > CONFIG.height + 60 || e.x < -80 || e.x > CONFIG.width + 80) {
      e.dead = true;
      continue;
    }
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    const dist = Math.hypot(dx, dy);
    const touch = e.radius + player.radius - 4;
    if (dist < touch && player.invuln <= 0) {
      events.hits.push(e);
      e.dead = true;
      continue;
    }
    // Near miss: it passed close (under 70px) without touching, once each.
    if (!e.nearMissed && dist < 72 && dist >= touch && e.y > player.y - 120) {
      e.nearMissed = true;
      events.nearMisses.push(e);
    }
  }
  return events;
}

// A bullet hit: damage the enemy, split splitters, report the kill.
export function hitEnemy(enemy, rng, speed) {
  enemy.hp -= 1;
  if (enemy.hp > 0) return { killed: false, children: [] };
  enemy.dead = true;
  if (enemy.kind === 'splitter') {
    return {
      killed: true,
      children: [spawnMini(rng, enemy.x - 18, enemy.y, speed), spawnMini(rng, enemy.x + 18, enemy.y, speed)],
    };
  }
  return { killed: true, children: [] };
}
