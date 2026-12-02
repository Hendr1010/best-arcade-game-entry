// Canvas drawing for the world: night sky, the lantern-ship, enemies,
// stars, pickups, bullets and particles. HUD (score, lives, wave) lives
// in hud.js; this file only draws the playfield.
import { CONFIG } from './config.js';

function drawBackground(ctx, state, t) {
  const g = ctx.createLinearGradient(0, 0, 0, CONFIG.height);
  g.addColorStop(0, '#0b1030');
  g.addColorStop(0.55, '#141b45');
  g.addColorStop(1, '#2a1a4d');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  // Parallax stars, two layers drifting down slowly.
  ctx.fillStyle = '#ffffff';
  for (const s of state.skyStars) {
    const y = (s.y + t * s.speed) % CONFIG.height;
    ctx.globalAlpha = s.alpha;
    ctx.fillRect(s.x, y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
  // Distant hills + ground line, so the sky has a floor.
  ctx.fillStyle = '#0a0d24';
  ctx.beginPath();
  ctx.moveTo(0, CONFIG.groundY);
  for (let x = 0; x <= CONFIG.width; x += 80) {
    ctx.lineTo(x, CONFIG.groundY - 18 - Math.sin(x * 0.01 + 2) * 10);
  }
  ctx.lineTo(CONFIG.width, CONFIG.height);
  ctx.lineTo(0, CONFIG.height);
  ctx.fill();
  ctx.fillStyle = '#3d2b6b';
  ctx.fillRect(0, CONFIG.groundY, CONFIG.width, 3);
}

function drawShip(ctx, player, t) {
  // Engine trail.
  for (let i = 0; i < player.trail.length; i++) {
    const p = player.trail[i];
    ctx.globalAlpha = (i / player.trail.length) * 0.35;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(p.x, p.y + 16, 4 + i * 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (player.invuln > 0 && Math.floor(t * 14) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }
  // Glow.
  const glow = ctx.createRadialGradient(player.x, player.y, 4, player.x, player.y, 52);
  glow.addColorStop(0, 'rgba(255, 190, 80, 0.55)');
  glow.addColorStop(1, 'rgba(255, 190, 80, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 52, 0, Math.PI * 2);
  ctx.fill();
  // Hull: a small lantern-ship, gold with a teal canopy.
  ctx.fillStyle = '#ffc94d';
  ctx.beginPath();
  ctx.moveTo(player.x, player.y - 22);
  ctx.lineTo(player.x + 16, player.y + 10);
  ctx.lineTo(player.x + 8, player.y + 16);
  ctx.lineTo(player.x - 8, player.y + 16);
  ctx.lineTo(player.x - 16, player.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2dd4bf';
  ctx.beginPath();
  ctx.arc(player.x, player.y - 4, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff7cc';
  ctx.beginPath();
  ctx.arc(player.x, player.y - 4, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Shield ring.
  if (player.shield) {
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 30 + Math.sin(t * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawEnemy(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);
  if (e.kind === 'meteor' || e.kind === 'mini') {
    ctx.fillStyle = e.kind === 'mini' ? '#f87171' : '#ef4444';
    ctx.beginPath();
    ctx.moveTo(0, -e.radius);
    ctx.lineTo(e.radius * 0.85, -e.radius * 0.3);
    ctx.lineTo(e.radius * 0.6, e.radius * 0.8);
    ctx.lineTo(-e.radius * 0.6, e.radius * 0.85);
    ctx.lineTo(-e.radius * 0.9, -e.radius * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fca5a5';
    ctx.beginPath();
    ctx.arc(-e.radius * 0.25, -e.radius * 0.2, e.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'seeker') {
    ctx.fillStyle = '#a855f7';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e9d5ff';
    ctx.beginPath();
    ctx.arc(-6, -3, 4, 0, Math.PI * 2);
    ctx.arc(6, -3, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7c3aed';
    ctx.beginPath();
    ctx.arc(-6, -3, 2, 0, Math.PI * 2);
    ctx.arc(6, -3, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d8b4fe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 6, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else if (e.kind === 'splitter') {
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fdba74';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-e.radius * 0.6, 0);
    ctx.lineTo(e.radius * 0.6, 0);
    ctx.moveTo(0, -e.radius * 0.6);
    ctx.lineTo(0, e.radius * 0.6);
    ctx.stroke();
    ctx.fillStyle = '#fff7ed';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('x2', 0, 1);
  }
  ctx.restore();
}

function drawPickup(ctx, p, t) {
  const bob = Math.sin(p.phase) * 3;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  if (p.kind === 'star') {
    ctx.fillStyle = '#ffd700';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * 4 * Math.PI) / 5;
      const r = i % 2 === 0 ? 13 : 6;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  } else if (p.kind === 'shield') {
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#083344';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('S', 0, 1);
  } else if (p.kind === 'mult') {
    ctx.fillStyle = '#e879f9';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b0764';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('x2', 0, 1);
  }
  ctx.restore();
}

export function renderWorld(ctx, state, t) {
  // Shake is drawn from the clock, never from the gameplay RNG, so
  // rendering can never change the deterministic simulation.
  const shakeX = state.particles.shake > 0 ? Math.sin(t * 61) * state.particles.shake * 0.5 : 0;
  const shakeY = state.particles.shake > 0 ? Math.cos(t * 53) * state.particles.shake * 0.5 : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawBackground(ctx, state, t);
  for (const p of state.pickups) drawPickup(ctx, p, t);
  for (const e of state.enemies) drawEnemy(ctx, e);
  ctx.fillStyle = '#7dd3fc';
  for (const b of state.bullets) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.status === 'playing' || state.status === 'paused' || state.status === 'over') {
    drawShip(ctx, state.player, t);
  }
  for (const s of state.particles.sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  for (const ft of state.particles.texts) {
    ctx.globalAlpha = Math.max(0, ft.life);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
