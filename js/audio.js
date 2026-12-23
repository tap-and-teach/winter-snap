// Реалистичные звуки игральных карт (шуршание бумаги/картона и хлопок об бархатный стол)
// Реализованы через Web Audio API + фильтрованный шум (без внешних mp3).

let audioCtx = null;
let noiseBuffer = null;
let muted = false;

try {
  muted = localStorage.getItem('winter-snap-muted') === '1';
} catch {
  muted = false;
}

function getCtx() {
  if (muted) return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getNoiseBuffer(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const length = Math.floor(ctx.sampleRate * 0.5);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Лёгкий розоватый оттенок для тёплой бумажной фактуры
  let b0 = 0;
  let b1 = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99 * b0 + white * 0.08;
    b1 = 0.9 * b1 + white * 0.18;
    data[i] = Math.max(-1, Math.min(1, white * 0.55 + b0 + b1));
  }
  noiseBuffer = buffer;
  return buffer;
}

function paperBurst({ delay = 0, duration = 0.09, freq = 1800, endFreq = 900, q = 1.6, gainPeak = 0.22, filterType = 'bandpass' }) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(freq, now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(120, endFreq), now + duration);
  filter.Q.setValueAtTime(q, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.012, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now, Math.random() * 0.18, duration + 0.02);
  src.stop(now + duration + 0.03);
}

function feltThud({ delay = 0, startFreq = 140, endFreq = 58, duration = 0.08, gainPeak = 0.16 }) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(startFreq, now);
  osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.015);
}

function softChime(freq, duration, volume = 0.065, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function isMuted() {
  return muted;
}

export function setMuted(val) {
  muted = Boolean(val);
  try {
    localStorage.setItem('winter-snap-muted', muted ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

// Звук выкладывания бумажной карты на суконный стол
export function playFlip() {
  // 1) Лёгкий шорох картона (скольжение пальцем)
  paperBurst({ delay: 0, duration: 0.065, freq: 2900, endFreq: 1600, q: 1.4, gainPeak: 0.14 });
  // 2) Мягкий шлепок карты о бархатное сукно
  paperBurst({ delay: 0.048, duration: 0.045, freq: 1100, endFreq: 420, q: 0.9, gainPeak: 0.22, filterType: 'lowpass' });
  feltThud({ delay: 0.05, startFreq: 150, endFreq: 68, duration: 0.055, gainPeak: 0.09 });
}

// Быстрое перетасовывание / переворот стопки обратно в колоду
export function playShuffle() {
  for (let i = 0; i < 4; i += 1) {
    paperBurst({
      delay: i * 0.045,
      duration: 0.05,
      freq: 2400 + i * 250,
      endFreq: 1100,
      q: 1.8,
      gainPeak: 0.12,
    });
  }
}

// Уверенный хлопок ладонью по картам при верном SNAP!
export function playSnapWin() {
  paperBurst({ delay: 0, duration: 0.055, freq: 1900, endFreq: 650, q: 1.0, gainPeak: 0.34, filterType: 'lowpass' });
  feltThud({ delay: 0, startFreq: 175, endFreq: 52, duration: 0.11, gainPeak: 0.24 });
  paperBurst({ delay: 0.06, duration: 0.08, freq: 2700, endFreq: 1200, q: 1.5, gainPeak: 0.14 });
  // Еле слышный тёплый колокольчик успеха
  softChime(587.33, 0.22, 0.05, 0.07);
  softChime(880, 0.28, 0.045, 0.12);
}

// Глухой двойной стук по столу при ложном SNAP
export function playSnapFalse() {
  feltThud({ delay: 0, startFreq: 125, endFreq: 52, duration: 0.09, gainPeak: 0.2 });
  paperBurst({ delay: 0, duration: 0.04, freq: 650, endFreq: 260, q: 1.1, gainPeak: 0.14, filterType: 'lowpass' });
  feltThud({ delay: 0.11, startFreq: 98, endFreq: 42, duration: 0.12, gainPeak: 0.16 });
}

// Мягкий благородный аккорд за верный перевод
export function playQuizCorrect() {
  softChime(523.25, 0.22, 0.055, 0);
  softChime(659.25, 0.25, 0.055, 0.06);
  softChime(783.99, 0.34, 0.06, 0.12);
}

// Спокойный приглушённый звук при ошибке
export function playQuizWrong() {
  softChime(280, 0.18, 0.045, 0);
  softChime(220, 0.28, 0.04, 0.09);
}
