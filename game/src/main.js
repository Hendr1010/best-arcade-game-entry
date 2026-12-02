// STARFALL RUSH — the game loop. Pure logic (createGame / stepGame) is
// separate from the browser bootstrap below, so the same code runs in
// Node tests and in desktop Chrome with no difference in outcome.
import { CONFIG, waveName } from './config.js';
import { createRng, range } from './random.js';
import { createInput, attachInput } from './input.js';
import { createPlayer, stepPlayer, playerCanShoot, playerShoot } from './player.js';
import {
  spawnMeteor,
  spawnSeeker,
  spawnSplitter,
  stepEnemies,
  hitEnemy,
} from './enemies.js';
import { spawnStar, spawnShield, spawnMult, stepPickups } from './pickups.js';
import { createWaveState, shuffleQueue, stepWave, waveCleared } from './waves.js';
import {
  createParticles,
  burst,
  floatText,
  addShake,
  stepParticles,
} from './particles.js';
import { createAudio, sfx } from './audio.js';
import { renderWorld } from './render.js';
import { drawHud, drawTitle, drawGameOver } from './hud.js';
import { applyShot } from './shots.js';

export function createGame(seed = 1) {
  const rng = createRng(seed);
  const skyStars = [];
  for (let i = 0; i < 110; i++) {
    skyStars.push({
      x: range(rng, 0, CONFIG.width),
      y: range(rng, 0, CONFIG.height),
      size: range(rng, 1, 3),
      alpha: range(rng, 0.3, 0.9),
      speed: range(rng, 4, 18),
    });
  }
  const waveState = createWaveState(1);
  shuffleQueue(waveState.queue, rng);
  return {
    rng,
    seed,
    time: 0,
    status: 'title',
    score: 0,
    best: 0,
    combo: 1,
    comboTimer: 0,
    mult: 1,
    multTimer: 0,
    wave: 1,
    waveState,
    player: createPlayer(),
    enemies: [],
    pickups: [],
    bullets: [],
    particles: createParticles(),
    audio: createAudio(),
    skyStars,
    stats: { nearMisses: 0, maxCombo: 1, stars: 0, kills: 0 },
    deathReason: '',
    prevPause: false,
    starTimer: 0,
  };
}

function startGame(state) {
  const seed = state.seed;
  const best = state.best;
  const fresh = createGame(seed);
  fresh.best = best;
  fresh.status = 'playing';
  Object.assign(state, fresh);
  state.status = 'playing';
}

function multOf(state) {
  return state.multTimer > 0 ? 2 : 1;
}

function addScore(state, base, x, y, label) {
  const gained = base * state.combo * multOf(state);
  state.score += gained;
  if (label) floatText(state.particles, x, y, `+${gained} ${label}`, '#ffd700');
  return gained;
}

export function stepGame(state, input, dt) {
  if (state.status === 'title') {
    if (input.anyKey || input.shoot || input.mouseDown) {
      startGame(state);
    }
    return;
  }
  if (state.status === 'over') {
    if (input.restart || input.shoot || input.anyKey) {
      input.anyKey = false;
      input.shoot = false;
      startGame(state);
    }
    return;
  }
  // Pause is an edge: only toggle on the key going down.
  if (input.pause && !state.prevPause) {
    state.status = state.status === 'paused' ? 'playing' : 'paused';
  }
  state.prevPause = input.pause;
  if (state.status === 'paused') return;

  state.time += dt;
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 1;
  }
  if (state.multTimer > 0) state.multTimer -= dt;

  stepPlayer(state.player, input, dt);

  // Shooting.
  if (input.shoot && playerCanShoot(state.player)) {
    state.bullets.push(playerShoot(state.player));
    sfx.shoot(state.audio);
  }

  // Bullets fly and hit enemies.
  for (const b of state.bullets) {
    b.y += b.vy * dt;
    b.x += b.vx * dt;
    if (b.y < -20) b.dead = true;
  }
  for (const b of state.bullets) {
    if (b.dead) continue;
    for (const e of state.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - b.x, e.y - b.y);
      if (d < e.radius + b.radius) {
        b.dead = true;
        const res = hitEnemy(e, state.rng, state.waveState.plan.speed);
        burst(state.particles, state.rng, e.x, e.y, '#fca5a5', 6, 140);
        if (res.killed) {
          state.stats.kills += 1;
          addScore(state, CONFIG.meteorValue, e.x, e.y, e.kind === 'splitter' ? 'split!' : '');
          burst(state.particles, state.rng, e.x, e.y, '#ef4444', 12, 220);
          for (const child of res.children) state.enemies.push(child);
        }
        break;
      }
    }
  }
  state.bullets = state.bullets.filter((b) => !b.dead);

  // Wave director spawns the next enemy or star.
  const kind = stepWave(state.waveState, dt);
  if (kind === 'meteor') state.enemies.push(spawnMeteor(state.rng, state.waveState.plan.speed));
  else if (kind === 'seeker') state.enemies.push(spawnSeeker(state.rng, state.waveState.plan.speed));
  else if (kind === 'splitter') state.enemies.push(spawnSplitter(state.rng, state.waveState.plan.speed));
  else if (kind === 'star') state.pickups.push(spawnStar(state.rng));
  // A rare shield every wave, a multiplier from wave 2 on.
  state.starTimer -= dt;
  if (state.starTimer <= 0) {
    state.starTimer = 9;
    if (state.wave >= 2 && state.rng() < 0.5) state.pickups.push(spawnMult(state.rng));
    else state.pickups.push(spawnShield(state.rng));
  }

  // Enemies move; hits and near misses pay out here.
  const events = stepEnemies(state.enemies, state.player, dt, state.rng, state.waveState.plan.speed);
  for (const e of events.nearMisses) {
    state.stats.nearMisses += 1;
    addScore(state, CONFIG.nearMissValue, e.x, e.y - 20, 'near miss!');
    sfx.nearMiss(state.audio);
  }
  for (const e of events.hits) {
    if (state.player.shield) {
      state.player.shield = false;
      state.player.invuln = 1.2;
      burst(state.particles, state.rng, state.player.x, state.player.y, '#22d3ee', 14, 240);
      floatText(state.particles, state.player.x, state.player.y - 30, 'SHIELD!', '#22d3ee');
      continue;
    }
    state.player.lives -= 1;
    state.player.invuln = CONFIG.invulnTime;
    state.deathReason = e.kind === 'seeker' ? 'Hit by a Seeker!' : e.kind === 'splitter' ? 'Hit by a Splitter!' : 'Hit by a Meteor!';
    addShake(state.particles, 10);
    burst(state.particles, state.rng, state.player.x, state.player.y, '#f43f5e', 18, 260);
    sfx.hit(state.audio);
    if (state.player.lives <= 0) {
      state.status = 'over';
      state.best = Math.max(state.best, state.score);
      try {
        if (typeof localStorage !== 'undefined') localStorage.setItem('starfall-rush-best', String(state.best));
      } catch {
        // Storage is optional.
      }
    }
  }
  state.enemies = state.enemies.filter((e) => !e.dead);

  // Pickups: stars raise the combo, shield and mult grant powers.
  const collected = stepPickups(state.pickups, state.player, dt);
  for (const p of collected) {
    if (p.kind === 'star') {
      state.stats.stars += 1;
      state.combo = Math.min(5, state.combo + 1);
      state.comboTimer = CONFIG.comboWindow;
      state.stats.maxCombo = Math.max(state.stats.maxCombo, state.combo);
      addScore(state, CONFIG.starValue, p.x, p.y, '');
      burst(state.particles, state.rng, p.x, p.y, '#ffd700', 8, 150);
      sfx.catchStar(state.audio);
    } else if (p.kind === 'shield') {
      state.player.shield = true;
      floatText(state.particles, p.x, p.y, 'SHIELD!', '#22d3ee');
      sfx.powerUp(state.audio);
    } else if (p.kind === 'mult') {
      state.multTimer = CONFIG.multTime;
      floatText(state.particles, p.x, p.y, 'x2 SCORE!', '#e879f9');
      sfx.powerUp(state.audio);
    }
  }
  state.pickups = state.pickups.filter((p) => !p.dead);

  // Wave clear pays and the next wave starts.
  if (state.status === 'playing' && waveCleared(state.waveState, state.enemies)) {
    state.waveState.cleared = true;
    state.score += CONFIG.waveClearValue * multOf(state);
    floatText(state.particles, CONFIG.width / 2, 280, `WAVE CLEAR +${CONFIG.waveClearValue}`, '#ffd700');
    sfx.waveClear(state.audio);
    state.wave += 1;
    state.waveState = createWaveState(state.wave);
    shuffleQueue(state.waveState.queue, state.rng);
  }

  stepParticles(state.particles, dt);
}

// ---- Browser bootstrap (only runs where document exists) ----
if (typeof document !== 'undefined') {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || 1);
  const game = createGame(seed);
  try {
    const saved = localStorage.getItem('starfall-rush-best');
    if (saved) game.best = Number(saved) || 0;
  } catch {
    // Storage is optional.
  }
  const input = createInput();
  attachInput(input, canvas);
  const shot = params.get('shot');
  if (shot) applyShot(game, shot);
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;
  function frame(now) {
    const elapsed = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += elapsed;
    while (acc >= STEP) {
      stepGame(game, input, STEP);
      input.anyKey = false;
      acc -= STEP;
    }
    renderWorld(ctx, game, now / 1000);
    drawHud(ctx, game);
    if (game.status === 'title') drawTitle(ctx, game);
    if (game.status === 'over') drawGameOver(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
