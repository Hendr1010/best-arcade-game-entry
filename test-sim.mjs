// STARFALL RUSH — local sim test: autopilot plays, determinism check.
// Run: node test-sim.mjs (from the repo root)
import { createGame, stepGame } from './game/src/main.js';
import { createInput } from './game/src/input.js';

function snapshot(state) {
  return JSON.stringify({
    score: state.score,
    wave: state.wave,
    lives: state.player.lives,
    status: state.status,
    x: Math.round(state.player.x),
    y: Math.round(state.player.y),
    enemies: state.enemies.length,
    pickups: state.pickups.length,
    stats: state.stats,
  });
}

function autopilot(state) {
  const input = createInput();
  // Start the game.
  if (state.status === 'title' || state.status === 'over') {
    input.anyKey = true;
    return input;
  }
  // Chase the nearest star; dodge the nearest enemy above us.
  let target = null;
  let best = Infinity;
  for (const p of state.pickups) {
    const d = Math.hypot(p.x - state.player.x, p.y - state.player.y);
    if (d < best) {
      best = d;
      target = p;
    }
  }
  let tx = state.player.x;
  let ty = state.player.y;
  if (target) {
    tx = target.x;
    ty = target.y;
  }
  for (const e of state.enemies) {
    const dx = e.x - state.player.x;
    const dy = e.y - state.player.y;
    if (dy < 0 && dy > -160 && Math.abs(dx) < 70) {
      tx = state.player.x + (dx > 0 ? -160 : 160);
      ty = state.player.y + 40;
      break;
    }
  }
  input.left = tx < state.player.x - 8;
  input.right = tx > state.player.x + 8;
  input.up = ty < state.player.y - 8;
  input.down = ty > state.player.y + 8;
  input.shoot = true;
  return input;
}

function runAutopilot(seed, seconds) {
  const state = createGame(seed);
  const steps = Math.floor(seconds * 60);
  for (let i = 0; i < steps; i++) {
    stepGame(state, autopilot(state), 1 / 60);
  }
  return { state, snap: snapshot(state) };
}

const a = runAutopilot(1, 60);
const b = runAutopilot(1, 60);
console.log('run A:', a.snap);
console.log('run B:', b.snap);
console.log('deterministic:', a.snap === b.snap ? 'YES' : 'NO');
console.log('score>0:', a.state.score > 0 ? 'YES' : 'NO', '| wave>=1:', a.state.wave >= 1, '| stars caught:', a.state.stats.stars);

// Idle player: no input at all — should eventually take hits / game over.
const idle = createGame(1);
const idleInput = createInput();
idleInput.anyKey = true;
stepGame(idle, idleInput, 1 / 60);
for (let i = 0; i < 60 * 90; i++) {
  const inp = createInput();
  stepGame(idle, inp, 1 / 60);
  if (idle.status === 'over') break;
}
console.log('idle after 90s:', idle.status, 'lives:', idle.player.lives, 'score:', idle.score);

if (a.snap !== b.snap) process.exit(1);
if (a.state.score <= 0) process.exit(1);
console.log('ALL OK');
