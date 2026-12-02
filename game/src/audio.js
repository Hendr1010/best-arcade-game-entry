// Procedural WebAudio sounds — no audio files, nothing loaded over the
// network. Every sound is a short oscillator blip, guarded so the game
// also runs with no audio device (headless screenshots, tests).
export function createAudio() {
  return { ctx: null, enabled: true };
}

function ensureCtx(audio) {
  if (audio.ctx) return audio.ctx;
  if (typeof window === 'undefined' || !window.AudioContext) return null;
  try {
    audio.ctx = new window.AudioContext();
  } catch {
    return null;
  }
  return audio.ctx;
}

export function playTone(audio, freq, dur, type = 'sine', vol = 0.12, slideTo = null) {
  if (!audio.enabled) return;
  const ctx = ensureCtx(audio);
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // Audio is decoration; a failure must never break the game.
  }
}

export const sfx = {
  catchStar(audio) {
    playTone(audio, 880, 0.09, 'sine', 0.1, 1320);
  },
  shoot(audio) {
    playTone(audio, 520, 0.07, 'square', 0.05, 260);
  },
  nearMiss(audio) {
    playTone(audio, 1400, 0.12, 'sine', 0.09, 1900);
  },
  hit(audio) {
    playTone(audio, 160, 0.3, 'sawtooth', 0.16, 50);
  },
  waveClear(audio) {
    playTone(audio, 523, 0.12, 'sine', 0.12);
    setTimeout(() => playTone(audio, 784, 0.16, 'sine', 0.12), 110);
  },
  powerUp(audio) {
    playTone(audio, 660, 0.1, 'triangle', 0.12, 990);
  },
};
