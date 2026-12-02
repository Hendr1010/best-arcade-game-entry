// The harvester ship: a small lantern-ship that flies freely in 2D.
// Moves with WASD / arrows, dashes with Shift, shoots with Space / click.
import { CONFIG } from './config.js';

export function createPlayer() {
  return {
    x: CONFIG.width / 2,
    y: CONFIG.height - 110,
    vx: 0,
    vy: 0,
    radius: CONFIG.playerRadius,
    lives: CONFIG.startLives,
    invuln: 0,
    dashTime: 0,
    dashCooldown: 0,
    dashX: 0,
    dashY: -1,
    fireCooldown: 0,
    shield: false,
    trail: [],
  };
}

export function stepPlayer(player, input, dt) {
  let ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(ax, ay);
  if (len > 0) {
    ax /= len;
    ay /= len;
    player.dashX = ax;
    player.dashY = ay;
  }
  if (player.dashCooldown > 0) player.dashCooldown -= dt;
  if (input.dash && player.dashCooldown <= 0 && player.dashTime <= 0) {
    player.dashTime = CONFIG.dashTime;
    player.dashCooldown = CONFIG.dashCooldown;
    player.invuln = Math.max(player.invuln, CONFIG.dashTime + 0.1);
  }
  if (player.dashTime > 0) {
    player.dashTime -= dt;
    player.vx = player.dashX * CONFIG.dashSpeed;
    player.vy = player.dashY * CONFIG.dashSpeed;
  } else {
    player.vx = ax * CONFIG.playerSpeed;
    player.vy = ay * CONFIG.playerSpeed;
  }
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.x = Math.max(28, Math.min(CONFIG.width - 28, player.x));
  player.y = Math.max(90, Math.min(CONFIG.groundY - 14, player.y));
  if (player.invuln > 0) player.invuln -= dt;
  if (player.fireCooldown > 0) player.fireCooldown -= dt;
  player.trail.push({ x: player.x, y: player.y });
  if (player.trail.length > 14) player.trail.shift();
}

export function playerCanShoot(player) {
  return player.fireCooldown <= 0;
}

export function playerShoot(player) {
  player.fireCooldown = CONFIG.fireCooldown;
  return {
    x: player.x,
    y: player.y - 22,
    vx: 0,
    vy: -CONFIG.bulletSpeed,
    radius: CONFIG.bulletRadius,
    dead: false,
  };
}
