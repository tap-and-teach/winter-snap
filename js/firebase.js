// Сетевой слой Winter Snap!
// Автоматически использует Firebase Realtime Database, если заполнены ключи в js/config.js.
// Если ключи пока пустые — включает локальный DemoBackend (две вкладки браузера + бот).

import { FIREBASE_CONFIG, isFirebaseConfigured } from './config.js';
import { DEFAULT_SETTINGS } from './game.js';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SESSION_KEY = 'winter-snap-session';
const PLAYER_ID_KEY = 'winter-snap-player-id';
const PLAYER_NAME_KEY = 'winter-snap-player-name';
const DEMO_PREFIX = 'winter-snap-demo-room:';
const DEMO_CHANNEL = 'winter-snap-demo-bus';

export function generateRoomCode() {
  let code = '';
  for (let i = 0; i < 4; i += 1) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export function getOrCreatePlayerId() {
  try {
    let id = localStorage.getItem(PLAYER_ID_KEY);
    if (!id) {
      id = `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      localStorage.setItem(PLAYER_ID_KEY, id);
    }
    return id;
  } catch {
    return `u_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function loadSavedName() {
  try {
    return localStorage.getItem(PLAYER_NAME_KEY) || '';
  } catch {
    return '';
  }
}

export function saveName(name) {
  try {
    localStorage.setItem(PLAYER_NAME_KEY, (name || '').trim().slice(0, 24));
  } catch {
    // ignore
  }
}

export function saveSession(session) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore
  }
}

export function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

function toArr(v) {
  if (Array.isArray(v)) return v;
  if (v && typeof v === 'object') return Object.values(v);
  return [];
}

function normalizeRoom(room) {
  if (!room) return null;
  const players = room.players || {};
  const meta = room.meta || {};
  meta.settings = {
    ...DEFAULT_SETTINGS,
    ...(meta.settings || {}),
    packIds: toArr(meta.settings?.packIds).length
      ? toArr(meta.settings.packIds)
      : DEFAULT_SETTINGS.packIds.slice(),
  };
  let state = room.state || null;
  if (state) {
    state = {
      ...state,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(state.settings || {}),
        packIds: toArr(state.settings?.packIds).length
          ? toArr(state.settings.packIds)
          : DEFAULT_SETTINGS.packIds.slice(),
      },
      decks: {
        p1: toArr(state.decks?.p1),
        p2: toArr(state.decks?.p2),
      },
      piles: {
        p1: toArr(state.piles?.p1),
        p2: toArr(state.piles?.p2),
      },
      stats: {
        p1: { snaps: 0, falseSnaps: 0, stars: 0, ...(state.stats?.p1 || {}) },
        p2: { snaps: 0, falseSnaps: 0, stars: 0, ...(state.stats?.p2 || {}) },
      },
      penalty: {
        p1: Number(state.penalty?.p1 || 0),
        p2: Number(state.penalty?.p2 || 0),
      },
      quiz: state.quiz
        ? { ...state.quiz, options: toArr(state.quiz.options) }
        : null,
    };
  }
  return { ...room, meta, players, state };
}

function makeRoomPayload(playerId, playerName) {
  const now = Date.now();
  return {
    meta: {
      hostId: playerId,
      createdAt: now,
      status: 'lobby', // 'lobby' | 'playing' | 'finished'
      settings: { ...DEFAULT_SETTINGS, packIds: DEFAULT_SETTINGS.packIds.slice() },
    },
    players: {
      p1: {
        id: playerId,
        name: playerName,
        online: true,
        ready: true,
        lastSeen: now,
      },
      p2: null,
    },
    state: null,
    snapClaim: null,
  };
}

// =========================================================
// Firebase Realtime Database Backend
// =========================================================
async function createFirebaseBackend() {
  const [appMod, dbMod] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js'),
  ]);

  const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(FIREBASE_CONFIG);
  const db = dbMod.getDatabase(app);
  const { ref, get, set, update, onValue, runTransaction, onDisconnect, serverTimestamp } = dbMod;

  const playerId = getOrCreatePlayerId();
  let activePresenceUnsub = null;
  let activeDisconnectRef = null;

  function attachPresence(code, slot) {
    if (activePresenceUnsub) {
      activePresenceUnsub();
      activePresenceUnsub = null;
    }
    const connectedRef = ref(db, '.info/connected');
    const onlineRef = ref(db, `rooms/${code}/players/${slot}/online`);
    const lastSeenRef = ref(db, `rooms/${code}/players/${slot}/lastSeen`);
    activeDisconnectRef = onDisconnect(onlineRef);

    activePresenceUnsub = onValue(connectedRef, (snap) => {
      if (snap.val() === true) {
        onDisconnect(onlineRef).set(false);
        onDisconnect(lastSeenRef).set(serverTimestamp());
        set(onlineRef, true);
        set(lastSeenRef, serverTimestamp());
      }
    });
  }

  return {
    mode: 'firebase',
    playerId,

    async createRoom(rawName) {
      const playerName = rawName.trim().slice(0, 24) || 'Player 1';
      let code = generateRoomCode();
      for (let i = 0; i < 6; i += 1) {
        const snap = await get(ref(db, `rooms/${code}/meta`));
        if (!snap.exists()) break;
        code = generateRoomCode();
      }
      await set(ref(db, `rooms/${code}`), makeRoomPayload(playerId, playerName));
      attachPresence(code, 'p1');
      saveSession({ roomCode: code, playerName, slot: 'p1' });
      return { code, slot: 'p1' };
    },

    async joinRoom(rawCode, rawName) {
      const code = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      const playerName = rawName.trim().slice(0, 24) || 'Player 2';
      if (code.length < 4) throw new Error('Введите код комнаты (4 символа).');

      const roomRef = ref(db, `rooms/${code}`);
      const snap = await get(roomRef);
      if (!snap.exists()) {
        throw new Error('Комната не найдена. Проверьте код или создайте новую.');
      }
      const room = snap.val();
      const players = room.players || {};

      let slot = null;
      if (players.p1 && players.p1.id === playerId) slot = 'p1';
      else if (players.p2 && players.p2.id === playerId) slot = 'p2';
      else if (!players.p2) slot = 'p2';
      else throw new Error('В этой комнате уже два игрока.');

      await set(ref(db, `rooms/${code}/players/${slot}`), {
        id: playerId,
        name: playerName,
        online: true,
        ready: true,
        lastSeen: Date.now(),
      });
      attachPresence(code, slot);
      saveSession({ roomCode: code, playerName, slot });
      return { code, slot };
    },

    subscribeRoom(code, onChange) {
      return onValue(ref(db, `rooms/${code}`), (snap) => {
        onChange(snap.exists() ? normalizeRoom(snap.val()) : null);
      });
    },

    async updateSettings(code, settings) {
      await set(ref(db, `rooms/${code}/meta/settings`), settings);
    },

    async startGame(code, initialState) {
      await update(ref(db, `rooms/${code}`), {
        'meta/status': 'playing',
        state: initialState,
        snapClaim: null,
      });
    },

    async updateState(code, nextState) {
      const status = nextState.winner ? 'finished' : 'playing';
      await update(ref(db, `rooms/${code}`), {
        'meta/status': status,
        state: nextState,
      });
    },

    async claimSnap(code, slot, type) {
      const claimRef = ref(db, `rooms/${code}/snapClaim`);
      const tx = await runTransaction(claimRef, (current) => {
        if (current) return undefined;
        return {
          by: slot,
          type,
          playerId,
          ts: serverTimestamp(),
        };
      });
      return { won: tx.committed, claim: tx.snapshot.val() };
    },

    async clearSnapClaim(code) {
      await set(ref(db, `rooms/${code}/snapClaim`), null);
    },

    async finishToLobby(code) {
      await update(ref(db, `rooms/${code}`), {
        'meta/status': 'lobby',
        state: null,
        snapClaim: null,
      });
    },

    async addBot(code, botName = 'Snowman Bot') {
      await set(ref(db, `rooms/${code}/players/p2`), {
        id: 'bot_winter',
        name: String(botName).trim().slice(0, 24) || 'Snowman Bot',
        online: true,
        ready: true,
        isBot: true,
        lastSeen: Date.now(),
      });
    },

    async submitFeedback(entry) {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await set(ref(db, `feedback/${id}`), {
        ...entry,
        ts: serverTimestamp(),
      });
      return { ok: true, id, local: false };
    },

    async disconnect() {
      if (activePresenceUnsub) {
        activePresenceUnsub();
        activePresenceUnsub = null;
      }
      if (activeDisconnectRef) {
        try {
          await activeDisconnectRef.cancel();
        } catch {
          // ignore
        }
        activeDisconnectRef = null;
      }
    },
  };
}

// =========================================================
// Local Demo Backend (BroadcastChannel + localStorage + bot)
// Работает сразу без ключей Firebase: можно открыть 2 вкладки
// или нажать «Потренироваться с ботом».
// =========================================================
function createDemoBackend() {
  const playerId = getOrCreatePlayerId();
  const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(DEMO_CHANNEL) : null;
  const listeners = new Map();

  function readRoom(code) {
    try {
      const raw = localStorage.getItem(DEMO_PREFIX + code);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function writeRoom(code, room) {
    try {
      localStorage.setItem(DEMO_PREFIX + code, JSON.stringify(room));
    } catch {
      // ignore quota errors
    }
    notifyLocal(code, room);
    if (channel) {
      channel.postMessage({ code, ts: Date.now() });
    }
  }

  function notifyLocal(code, room) {
    const subs = listeners.get(code);
    if (!subs) return;
    for (const fn of subs) fn(room);
  }

  if (channel) {
    channel.addEventListener('message', (ev) => {
      const code = ev.data?.code;
      if (code && listeners.has(code)) {
        notifyLocal(code, readRoom(code));
      }
    });
  }

  window.addEventListener('storage', (ev) => {
    if (ev.key && ev.key.startsWith(DEMO_PREFIX)) {
      const code = ev.key.slice(DEMO_PREFIX.length);
      if (listeners.has(code)) {
        notifyLocal(code, readRoom(code));
      }
    }
  });

  return {
    mode: 'demo',
    playerId,

    async createRoom(rawName) {
      const playerName = rawName.trim().slice(0, 24) || 'Player 1';
      const code = generateRoomCode();
      writeRoom(code, makeRoomPayload(playerId, playerName));
      saveSession({ roomCode: code, playerName, slot: 'p1' });
      return { code, slot: 'p1' };
    },

    async addBot(code, botName = 'Снеговик-бот') {
      const room = readRoom(code);
      if (!room) return;
      room.players = room.players || {};
      room.players.p2 = {
        id: 'bot_winter',
        name: botName,
        online: true,
        ready: true,
        isBot: true,
        lastSeen: Date.now(),
      };
      writeRoom(code, room);
    },

    async joinRoom(rawCode, rawName) {
      const code = String(rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      const playerName = rawName.trim().slice(0, 24) || 'Player 2';
      if (code.length < 4) throw new Error('Введите код комнаты (4 символа).');

      const room = readRoom(code);
      if (!room) {
        throw new Error('В демо-режиме комната видна только в этом же браузере (откройте 2-ю вкладку) или сыграйте с ботом.');
      }
      room.players = room.players || {};
      let slot = null;
      if (room.players.p1 && room.players.p1.id === playerId) slot = 'p1';
      else if (room.players.p2 && room.players.p2.id === playerId) slot = 'p2';
      else if (!room.players.p2 || room.players.p2.isBot) slot = 'p2';
      else {
        // В демо-режиме на одном браузере второй вкладкой может быть тот же localStorage id — разрешим p2
        slot = 'p2';
      }

      room.players[slot] = {
        id: slot === 'p2' ? `${playerId}_guest` : playerId,
        name: playerName,
        online: true,
        ready: true,
        isBot: false,
        lastSeen: Date.now(),
      };
      writeRoom(code, room);
      saveSession({ roomCode: code, playerName, slot });
      return { code, slot };
    },

    subscribeRoom(code, onChange) {
      if (!listeners.has(code)) listeners.set(code, new Set());
      const subs = listeners.get(code);
      subs.add(onChange);
      onChange(readRoom(code));
      return () => {
        subs.delete(onChange);
        if (subs.size === 0) listeners.delete(code);
      };
    },

    async updateSettings(code, settings) {
      const room = readRoom(code);
      if (!room) return;
      room.meta.settings = settings;
      writeRoom(code, room);
    },

    async startGame(code, initialState) {
      const room = readRoom(code);
      if (!room) return;
      room.meta.status = 'playing';
      room.state = initialState;
      room.snapClaim = null;
      writeRoom(code, room);
    },

    async updateState(code, nextState) {
      const room = readRoom(code);
      if (!room) return;
      room.meta.status = nextState.winner ? 'finished' : 'playing';
      room.state = nextState;
      writeRoom(code, room);
    },

    async claimSnap(code, slot, type) {
      const room = readRoom(code);
      if (!room) return { won: false, claim: null };
      if (room.snapClaim) return { won: false, claim: room.snapClaim };
      const claim = { by: slot, type, ts: Date.now() };
      room.snapClaim = claim;
      writeRoom(code, room);
      return { won: true, claim };
    },

    async clearSnapClaim(code) {
      const room = readRoom(code);
      if (!room) return;
      room.snapClaim = null;
      writeRoom(code, room);
    },

    async finishToLobby(code) {
      const room = readRoom(code);
      if (!room) return;
      room.meta.status = 'lobby';
      room.state = null;
      room.snapClaim = null;
      writeRoom(code, room);
    },

    async submitFeedback(entry) {
      const key = 'winter_snap_feedback';
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      let list = [];
      try { list = JSON.parse(localStorage.getItem(key) || '[]'); } catch { list = []; }
      list.push({ id, ...entry, ts: Date.now() });
      try { localStorage.setItem(key, JSON.stringify(list)); } catch {}
      return { ok: true, id, local: true, count: list.length };
    },

    async disconnect() {
      // nothing persistent
    },
  };
}

export async function createBackend() {
  if (isFirebaseConfigured()) {
    try {
      const fb = await Promise.race([
        createFirebaseBackend(),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('firebase-timeout')), 6500)
        ),
      ]);
      return fb;
    } catch (err) {
      console.warn('Firebase unavailable, falling back to local demo mode:', err);
      const demo = createDemoBackend();
      demo.fallbackReason = String(err?.message || 'network');
      return demo;
    }
  }
  return createDemoBackend();
}
