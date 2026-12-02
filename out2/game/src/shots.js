// Screenshot presets: deterministic game states reached from the URL
// (?shot=start|play|power|over&seed=1) so the shipped screenshots are
// real renders of this code, taken in a browser, never composited.
import { CONFIG } from './config.js';
import { createPlayer } from './player.js';
import { spawnMeteor, spawnSeeker, spawnSplitter } from './enemies.js';
import { spawnStar, spawnShield, spawnMult } from './pickups.js';
import { createWaveState, shuffleQueue } from './waves.js';
import { burst } from './particles.js';

export function applyShot(state, shot) {
  const rng = state.rng;
  state.player = createPlayer();
  state.enemies = [];
  state.pickups = [];
  state.bullets = [];
  state.score = 0;
  state.combo = 1;
  state.comboTimer = 0;
  state.multTimer = 0;
  state.wave = 3;
  state.waveState = createWaveState(3);
  shuffleQueue(state.waveState.queue, rng);
  state.waveState.banner = 0;
  state.stats = { nearMisses: 0, maxCombo: 1, stars: 0, kills: 0 };
  state.deathReason = '';
  if (shot === 'start') {
    state.status = 'title';
    state.wave = 1;
    state.score = 0;
    state.player.x = CONFIG.width / 2;
    state.player.y = CONFIG.height - 110;
    for (let i = 0; i < 6; i++) state.pickups.push(spawnStar(rng, 200 + i * 150, 120 + (i % 3) * 90));
    state.enemies.push(spawnMeteor(rng, 150, 200));
    state.enemies.push(spawnMeteor(rng, 150, 90));
    return;
  }
  if (shot === 'play') {
    state.status = 'playing';
    state.score = 1240;
    state.combo = 4;
    state.comboTimer = 2.4;
    state.stats = { nearMisses: 7, maxCombo: 4, stars: 42, kills: 18 };
    state.player.x = 640;
    state.player.y = 560;
    state.enemies.push(spawnMeteor(rng, 200, 180));
    state.enemies.push(spawnSeeker(rng, 200));
    state.enemies[1].y = 260;
    state.enemies.push(spawnSplitter(rng, 200));
    state.enemies[2].y = 120;
    state.enemies.push(spawnMeteor(rng, 200, 320));
    for (let i = 0; i < 5; i++) state.pickups.push(spawnStar(rng, 300 + i * 140, 200 + (i % 2) * 120));
    burst(state.particles, rng, 640, 420, '#ffd700', 10, 160);
    return;
  }
  if (shot === 'power') {
    state.status = 'playing';
    state.score = 2310;
    state.combo = 5;
    state.comboTimer = 2.8;
    state.multTimer = 7;
    state.player.shield = true;
    state.stats = { nearMisses: 12, maxCombo: 5, stars: 71, kills: 26 };
    state.player.x = 560;
    state.player.y = 540;
    state.enemies.push(spawnSplitter(rng, 200));
    state.enemies[0].y = 150;
    state.enemies.push(spawnSeeker(rng, 200));
    state.enemies[1].y = 300;
    state.enemies.push(spawnMeteor(rng, 200, 220));
    state.pickups.push(spawnShield(rng));
    state.pickups[0].x = 480;
    state.pickups[0].y = 420;
    state.pickups.push(spawnMult(rng));
    state.pickups[1].x = 700;
    state.pickups[1].y = 380;
    for (let i = 0; i < 4; i++) state.pickups.push(spawnStar(rng, 350 + i * 160, 240));
    return;
  }
  if (shot === 'over') {
    state.status = 'over';
    state.score = 1058;
    state.best = 1058;
    state.wave = 11;
    state.player.lives = 0;
    state.stats = { nearMisses: 23, maxCombo: 5, stars: 96, kills: 41 };
    state.deathReason = 'Hit by a Seeker!';
    state.enemies.push(spawnMeteor(rng, 200, 140));
    state.enemies.push(spawnMeteor(rng, 200, 260));
    state.enemies.push(spawnSeeker(rng, 200));
    state.enemies[2].y = 420;
    for (let i = 0; i < 3; i++) state.pickups.push(spawnStar(rng, 250 + i * 200, 180));
    return;
  }
  state.status = 'title';
}
