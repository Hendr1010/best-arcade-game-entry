// Wave director: builds each wave's spawn queue from the plan, then
// releases enemies and stars on a timer. A wave ends when its queue is
// empty and no enemy remains — then the clear bonus pays and the next
// wave begins with a banner.
import { wavePlan } from './config.js';

export function createWaveState(wave) {
  const plan = wavePlan(wave);
  const queue = [];
  for (let i = 0; i < plan.meteors; i++) queue.push('meteor');
  for (let i = 0; i < plan.seekers; i++) queue.push('seeker');
  for (let i = 0; i < plan.splitters; i++) queue.push('splitter');
  for (let i = 0; i < plan.stars; i++) queue.push('star');
  // Shuffle the queue with the game's RNG at build time (caller passes rng).
  return { wave, plan, queue, timer: 0.6, banner: 2.2, cleared: false };
}

export function shuffleQueue(queue, rng) {
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = queue[i];
    queue[i] = queue[j];
    queue[j] = t;
  }
}

// Returns the next spawn kind due this step, or null.
export function stepWave(state, dt) {
  if (state.banner > 0) state.banner -= dt;
  if (state.queue.length === 0) return null;
  state.timer -= dt;
  if (state.timer <= 0) {
    state.timer = state.plan.interval;
    return state.queue.shift();
  }
  return null;
}

export function waveCleared(state, enemies) {
  return state.queue.length === 0 && enemies.length === 0 && !state.cleared;
}
