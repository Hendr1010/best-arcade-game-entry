// STARFALL RUSH — game tuning, one place for every number.
// All sizes are in logical pixels on a 1280x720 stage.
export const CONFIG = {
  width: 1280,
  height: 720,
  groundY: 688,
  playerSpeed: 430,
  playerRadius: 18,
  dashSpeed: 900,
  dashTime: 0.22,
  dashCooldown: 2.0,
  bulletSpeed: 760,
  bulletRadius: 5,
  fireCooldown: 0.16,
  startLives: 3,
  comboWindow: 3.0,
  maxCombo: 5,
  multTime: 10.0,
  invulnTime: 1.6,
  starValue: 10,
  meteorValue: 15,
  nearMissValue: 25,
  waveClearValue: 100,
  starFallSpeed: 95,
  meteorBaseSpeed: 150,
  seekerSpeed: 130,
  gravity: 0,
};

export const WAVE_NAMES = {
  1: 'First Light',
  2: 'Falling Embers',
  3: 'Meteor Storm',
  4: 'Seeker Swarm',
  5: 'Splitter Rain',
  6: 'Starfall Fury',
};

export function waveName(wave) {
  return WAVE_NAMES[wave] || `Starfall ${wave}`;
}

// Spawn plan for a wave: how many of each enemy, and how fast they arrive.
export function wavePlan(wave) {
  const meteors = 6 + wave * 3;
  const seekers = wave >= 2 ? wave - 1 : 0;
  const splitters = wave >= 3 ? Math.floor(wave / 2) : 0;
  const stars = 10 + wave * 2;
  return {
    meteors,
    seekers,
    splitters,
    stars,
    interval: Math.max(0.35, 0.95 - wave * 0.07),
    speed: CONFIG.meteorBaseSpeed + wave * 18,
  };
}
