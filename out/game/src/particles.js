// Particles and floating score text: the instant feedback that makes a
// catch, a hit and a near-miss readable in the same frame they happen.
import { range } from './random.js';

export function createParticles() {
  return { sparks: [], texts: [], shake: 0 };
}

export function burst(particles, rng, x, y, color, n = 12, speed = 220) {
  for (let i = 0; i < n; i++) {
    const a = range(rng, 0, Math.PI * 2);
    const v = range(rng, speed * 0.3, speed);
    particles.sparks.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: range(rng, 0.3, 0.7),
      maxLife: 0.7,
      color,
      size: range(rng, 2, 5),
    });
  }
}

export function floatText(particles, x, y, text, color) {
  particles.texts.push({ x, y, text, color, life: 1.0 });
}

export function addShake(particles, amount) {
  particles.shake = Math.min(14, particles.shake + amount);
}

export function stepParticles(particles, dt) {
  for (const s of particles.sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= 0.96;
    s.vy *= 0.96;
    s.life -= dt;
  }
  particles.sparks = particles.sparks.filter((s) => s.life > 0);
  for (const t of particles.texts) {
    t.y -= 46 * dt;
    t.life -= dt * 0.9;
  }
  particles.texts = particles.texts.filter((t) => t.life > 0);
  if (particles.shake > 0) particles.shake = Math.max(0, particles.shake - dt * 34);
}
