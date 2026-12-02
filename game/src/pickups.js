// Pickups that fall from the sky and pay for risk.
//  - star: gold, +10 x combo — the bread and butter, drifts down slowly.
//  - shield: cyan, absorbs the next hit — spawns rarely, worth a detour.
//  - mult: magenta, x2 score for 10s — spawns high in the danger zone.
import { CONFIG } from './config.js';
import { range } from './random.js';

export function spawnStar(rng, x, y = -20) {
  return {
    kind: 'star',
    x: x ?? range(rng, 40, CONFIG.width - 40),
    y,
    vx: 0,
    vy: CONFIG.starFallSpeed,
    radius: 12,
    dead: false,
    phase: range(rng, 0, 6.28),
  };
}

export function spawnShield(rng) {
  return {
    kind: 'shield',
    x: range(rng, 120, CONFIG.width - 120),
    y: -20,
    vx: 0,
    vy: 110,
    radius: 15,
    dead: false,
    phase: 0,
  };
}

export function spawnMult(rng) {
  return {
    kind: 'mult',
    x: range(rng, 200, CONFIG.width - 200),
    y: -20,
    vx: 0,
    vy: 130,
    radius: 15,
    dead: false,
    phase: 0,
  };
}

// Stars drift toward the player when close (magnet), everything falls.
// Returns the pickups collected this step.
export function stepPickups(pickups, player, dt) {
  const collected = [];
  for (const p of pickups) {
    p.phase += dt * 4;
    const dx = player.x - p.x;
    const dy = player.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (p.kind === 'star' && dist < 130 && dist > 1) {
      p.vx = (dx / dist) * 160;
      p.vy = (dy / dist) * 160 + 40;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.y > CONFIG.height + 30) {
      p.dead = true;
      continue;
    }
    if (dist < p.radius + player.radius + 6) {
      p.dead = true;
      collected.push(p);
    }
  }
  return collected;
}
