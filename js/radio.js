// Настоящее онлайн рождественское радио Winter Snap! (181.fm — бесплатно, HTTPS, стабильно работает без VPN)
// Плюс встроенная резервная музыкальная шкатулка (Web Audio API), если поток недоступен или нет интернета.

const STORAGE_VOL_KEY = 'winter_snap_radio_vol';
const STORAGE_TRACK_KEY = 'winter_snap_radio_track';

export const RADIO_STATIONS = [
  {
    id: 'classic-christmas',
    title: 'Classic Christmas',
    type: 'stream',
    urls: [
      'https://listen.181fm.com/181-xtraditional_128k.mp3',
      'https://listen.181fm.com/181-xstandards_128k.mp3',
    ],
  },
  {
    id: 'xmas-standards',
    title: 'Christmas Jazz',
    type: 'stream',
    urls: [
      'https://listen.181fm.com/181-xstandards_128k.mp3',
      'https://listen.181fm.com/181-xsmooth_128k.mp3',
    ],
  },
  {
    id: 'smooth-christmas',
    title: 'Smooth Christmas',
    type: 'stream',
    urls: [
      'https://listen.181fm.com/181-xsmooth_128k.mp3',
      'https://listen.181fm.com/181-xtraditional_128k.mp3',
    ],
  },
  {
    id: 'xmas-oldies',
    title: 'Holiday Oldies',
    type: 'stream',
    urls: [
      'https://listen.181fm.com/181-xoldies_128k.mp3',
      'https://listen.181fm.com/181-xtraditional_128k.mp3',
    ],
  },
  {
    id: 'music-box',
    title: 'Music Box',
    type: 'synth',
    urls: [],
  },
];

// ---- Резервная музыкальная шкатулка (если поток заблокирован/нет интернета) ----
const NOTE = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, C3: 130.81, F3: 174.61, G3: 196.00,
};
const SYNTH_NOTES = [
  ['G4', 1.5, 'C3'], ['A4', 0.5], ['G4', 1], ['E4', 3, 'C3'],
  ['G4', 1.5, 'C3'], ['A4', 0.5], ['G4', 1], ['E4', 3, 'C3'],
  ['D5', 2, 'G3'], ['D5', 1], ['B4', 3, 'G3'],
  ['C5', 2, 'C3'], ['C5', 1], ['G4', 3, 'C3'],
  ['A4', 2, 'F3'], ['A4', 1], ['C5', 1.5, 'F3'], ['B4', 0.5], ['A4', 1],
  ['G4', 1.5, 'C3'], ['A4', 0.5], ['G4', 1], ['E4', 3, 'C3'],
  ['D5', 2, 'G3'], ['D5', 1], ['F5', 1.5, 'G3'], ['D5', 0.5], ['B4', 1],
  ['C5', 3, 'C3'], ['E5', 3, 'C3'],
  ['C5', 1.5, 'C3'], ['G4', 0.5], ['E4', 1], ['G4', 1.5, 'G3'], ['F4', 0.5], ['D4', 1], ['C4', 4, 'C3'],
];

let synthCtx = null;
let synthGain = null;
let synthTimer = null;
let synthIdx = 0;

function perceptualGain(linear01) {
  const clamped = Math.max(0, Math.min(1, Number(linear01) || 0));
  return clamped * clamped; // квадратичная кривая для сверхточной тихой громкости на уроке!
}

function ensureSynth() {
  if (!synthCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    synthCtx = new AudioCtx();
    synthGain = synthCtx.createGain();
    synthGain.gain.value = perceptualGain(volume) * 0.85;
    synthGain.connect(synthCtx.destination);
  }
  if (synthCtx.state === 'suspended') synthCtx.resume().catch(() => {});
  return true;
}

function playSynthNote(freq, durSec, isBass) {
  if (!synthCtx || !synthGain || !freq) return;
  const now = synthCtx.currentTime;
  const osc = synthCtx.createOscillator();
  const env = synthCtx.createGain();
  osc.type = isBass ? 'triangle' : 'sine';
  osc.frequency.setValueAtTime(freq, now);
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(isBass ? 0.14 : 0.22, now + 0.014);
  env.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(0.28, durSec * 1.2));
  osc.connect(env);
  env.connect(synthGain);
  osc.start(now);
  osc.stop(now + Math.max(0.32, durSec * 1.4));
}

function tickSynth() {
  if (!playing || !usingSynthFallback) return;
  const [n, beats, b] = SYNTH_NOTES[synthIdx % SYNTH_NOTES.length];
  const dur = beats * (60 / 92);
  if (NOTE[n]) playSynthNote(NOTE[n], dur, false);
  if (b && NOTE[b]) playSynthNote(NOTE[b], dur * 1.8, true);
  synthIdx += 1;
  synthTimer = setTimeout(tickSynth, dur * 1000);
}

function stopSynth() {
  clearTimeout(synthTimer);
  synthTimer = null;
}

// ---- Состояние радио ----
let audioEl = null;
let playing = false;
let loading = false;
let usingSynthFallback = false;
let urlAttempt = 0;
let onStateChange = null;

let volume = (() => {
  try {
    const raw = localStorage.getItem(STORAGE_VOL_KEY);
    if (raw === null || raw === '') return 0.25;
    const saved = Number(raw);
    return Number.isFinite(saved) && saved >= 0 && saved <= 1 ? saved : 0.25;
  } catch {
    return 0.25;
  }
})();

let trackIndex = (() => {
  try {
    const saved = Number(localStorage.getItem(STORAGE_TRACK_KEY));
    return Number.isInteger(saved) && saved >= 0 && saved < RADIO_STATIONS.length ? saved : 0;
  } catch {
    return 0;
  }
})();

function emit(extra = {}) {
  if (typeof onStateChange === 'function') {
    onStateChange({ ...getRadioState(), ...extra });
  }
}

function ensureAudio() {
  if (audioEl) return audioEl;
  audioEl = new Audio();
  audioEl.preload = 'none';
  audioEl.volume = perceptualGain(volume);

  audioEl.addEventListener('playing', () => {
    loading = false;
    emit();
  });
  audioEl.addEventListener('waiting', () => {
    if (playing && !usingSynthFallback) {
      loading = true;
      emit();
    }
  });
  audioEl.addEventListener('error', () => {
    if (!playing || usingSynthFallback) return;
    const station = RADIO_STATIONS[trackIndex];
    if (station.type === 'stream' && urlAttempt + 1 < station.urls.length) {
      urlAttempt += 1;
      audioEl.src = station.urls[urlAttempt];
      audioEl.play().catch(() => {});
      return;
    }
    // Если поток недоступен (например, фаервол) — мягкий переход на встроенную шкатулку
    usingSynthFallback = true;
    loading = false;
    if (ensureSynth()) {
      tickSynth();
    }
    emit({ fallbackNotice: true });
  });
  return audioEl;
}

export function setRadioListener(fn) {
  onStateChange = fn;
}

export function getRadioState() {
  const station = RADIO_STATIONS[trackIndex];
  return {
    playing,
    loading,
    volume,
    trackIndex,
    usingSynthFallback,
    track: {
      id: station.id,
      title: usingSynthFallback && station.type === 'stream' ? 'Music Box' : station.title,
    },
  };
}

function playCurrentStation() {
  stopSynth();
  usingSynthFallback = false;
  urlAttempt = 0;
  const station = RADIO_STATIONS[trackIndex];

  if (station.type === 'synth') {
    if (audioEl) { audioEl.pause(); audioEl.removeAttribute('src'); }
    loading = false;
    usingSynthFallback = true;
    if (ensureSynth()) tickSynth();
    emit();
    return;
  }

  const el = ensureAudio();
  loading = true;
  el.volume = perceptualGain(volume);
  el.src = station.urls[0];
  emit();
  el.play().catch(() => {
    if (!playing) return;
    // Если браузер или сеть отклонили поток — переходим на резервный сервер / шкатулку
    if (urlAttempt + 1 < station.urls.length) {
      urlAttempt += 1;
      el.src = station.urls[urlAttempt];
      el.play().catch(() => {
        usingSynthFallback = true;
        loading = false;
        if (ensureSynth()) tickSynth();
        emit({ fallbackNotice: true });
      });
    } else {
      usingSynthFallback = true;
      loading = false;
      if (ensureSynth()) tickSynth();
      emit({ fallbackNotice: true });
    }
  });
}

export function toggleRadio() {
  if (playing) {
    stopRadio();
  } else {
    startRadio();
  }
  return getRadioState();
}

export function startRadio() {
  if (playing) return;
  playing = true;
  playCurrentStation();
}

export function stopRadio() {
  playing = false;
  loading = false;
  usingSynthFallback = false;
  stopSynth();
  if (audioEl) {
    audioEl.pause();
    audioEl.removeAttribute('src');
  }
  emit();
}

export function nextRadioTrack() {
  trackIndex = (trackIndex + 1) % RADIO_STATIONS.length;
  try { localStorage.setItem(STORAGE_TRACK_KEY, String(trackIndex)); } catch {}
  if (playing) {
    playCurrentStation();
  } else {
    usingSynthFallback = false;
    emit();
  }
  return getRadioState();
}

export function setRadioVolume(v) {
  volume = Math.max(0, Math.min(1, Number(v)));
  const gain = perceptualGain(volume);
  if (audioEl) audioEl.volume = gain;
  if (synthGain && synthCtx) synthGain.gain.setTargetAtTime(gain * 0.85, synthCtx.currentTime, 0.03);
  try { localStorage.setItem(STORAGE_VOL_KEY, String(volume)); } catch {}
  return getRadioState();
}
