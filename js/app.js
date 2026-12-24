import { PACKS } from '../data/packs.js';
import { CARDS } from '../data/cards.js';
import { icon, cardEmblemName } from './icons.js';
import {
  DEFAULT_SETTINGS,
  CHOICE_TIMER_MS,
  createInitialState,
  flipTopCard,
  applySnap,
  isMatch,
  toggleQuizLanguage,
  resolveOralQuiz,
  resolveChoiceQuiz,
  closeQuiz,
  finishByHost,
} from './game.js';
import {
  createBackend,
  loadSavedName,
  saveName,
  loadSession,
  clearSession,
} from './firebase.js';
import {
  playFlip,
  playShuffle,
  playSnapWin,
  playSnapFalse,
  playQuizCorrect,
  playQuizWrong,
  isMuted,
  setMuted,
} from './audio.js';
import {
  getRadioState,
  toggleRadio,
  nextRadioTrack,
  setRadioVolume,
  setRadioListener,
} from './radio.js';

const $ = (id) => document.getElementById(id);

const screens = {
  entry: $('screen-entry'),
  lobby: $('screen-lobby'),
  game: $('screen-game'),
  finish: $('screen-finish'),
};

const WINTER_ALIASES = [
  'Snow Owl',
  'Frosty Fox',
  'Cozy Elf',
  'Winter Star',
  'Silver Deer',
  'Hot Cocoa',
  'Magic Hat',
  'Golden Key',
  'Gingerbread',
  'Velvet Sled',
  'Jingle Bell',
  'Pine Cone',
  'Polar Bear',
  'Red Scarf',
  'Candy Cane',
  'Sugar Plum',
];

function pickRandomAlias(exclude = '') {
  const pool = WINTER_ALIASES.filter((a) => a !== exclude);
  return pool[Math.floor(Math.random() * pool.length)] || WINTER_ALIASES[0];
}

const appState = {
  backend: null,
  roomCode: null,
  slot: null, // 'p1' | 'p2'
  room: null,
  unsub: null,
  lastEventKey: null,
  lastPileIds: { opp: null, me: null },
  pendingAction: false,
  penaltyTimer: null,
  quizTimer: null,
  quizAutoCloseTimer: null,
  botTimer: null,
  toastTimer: null,
  currentScreen: 'entry',
  table3d: null,
  table3dPromise: null,
  table3dTried: false,
};

function isHost() {
  return appState.slot === 'p1';
}

function oppSlot() {
  return appState.slot === 'p1' ? 'p2' : 'p1';
}

function isEnglishScreen(name) {
  return name === 'game' || name === 'finish';
}

function hydrateStaticIcons() {
  document.querySelectorAll('[data-icon]').forEach((el) => {
    const name = el.dataset.icon;
    const size = Number(el.dataset.size || 18);
    el.innerHTML = icon(name, size);
  });
}

function updateTopbarLocale(screenName) {
  const en = isEnglishScreen(screenName);
  const isDemo = appState.backend?.mode === 'demo';
  const badge = $('backend-badge');
  badge.textContent = en
    ? (isDemo ? 'Demo (Local)' : 'Online')
    : (isDemo ? 'Демо (локально)' : 'Онлайн (Firebase)');
  badge.classList.toggle('demo', isDemo);

  const pill = $('room-pill');
  pill.style.display = screenName !== 'entry' && appState.roomCode ? '' : 'none';
  pill.textContent = appState.roomCode
    ? (en ? `Room: ${appState.roomCode}` : `Комната: ${appState.roomCode}`)
    : '';

  $('btn-leave').style.display = screenName !== 'entry' ? '' : 'none';
  $('btn-leave-label').textContent = en ? 'Leave' : 'Выйти';
  $('btn-host-finish').style.display = screenName === 'game' && isHost() ? '' : 'none';
  const fbLbl = $('btn-feedback-label');
  if (fbLbl) fbLbl.textContent = 'Feedback';
  updateMuteBtn(en);
}

async function ensureTable3D() {
  if (appState.table3dTried) return appState.table3d;
  if (appState.table3dPromise) return appState.table3dPromise;

  const canvas = $('table3d-canvas');
  const fallback = $('fallback-arena');
  appState.table3dPromise = (async () => {
    try {
      const mod = await import('./table3d.js');
      appState.table3d = mod.createTable3D(canvas);
    } catch (err) {
      console.warn('3D table failed to initialize, falling back to 2D view:', err);
      appState.table3d = null;
    }
    appState.table3dTried = true;
    appState.table3dPromise = null;
    if (!appState.table3d) {
      if (canvas) canvas.style.display = 'none';
      if (fallback) fallback.style.display = '';
    } else {
      if (canvas) canvas.style.display = '';
      if (fallback) fallback.style.display = 'none';
    }
    return appState.table3d;
  })();

  return appState.table3dPromise;
}

function showScreen(name) {
  appState.currentScreen = name;
  Object.entries(screens).forEach(([key, el]) => {
    el.classList.toggle('active', key === name);
  });
  const is3dActive = name === 'game';
  document.body.classList.toggle('mode-game', name === 'game' || name === 'finish');
  document.body.classList.toggle('mode-lobby', name === 'entry' || name === 'lobby');
  if (is3dActive) {
    if (appState.table3d) {
      document.body.classList.add('mode-3d');
      appState.table3d.setActive(true);
    } else {
      document.body.classList.remove('mode-3d');
      ensureTable3D().then((t3d) => {
        if (appState.currentScreen !== 'game') {
          if (t3d) t3d.setActive(false);
          return;
        }
        document.body.classList.toggle('mode-3d', Boolean(t3d));
        if (t3d) {
          t3d.setActive(true);
          if (appState.room?.state) {
            t3d.syncGameState(appState.room.state, appState.slot);
          }
        } else if (appState.room?.state) {
          const st = appState.room.state;
          const opp = oppSlot();
          renderPile($('opp-pile'), (st.piles && st.piles[opp]) || [], st.settings, false, 'opp');
          renderPile($('me-pile'), (st.piles && st.piles[appState.slot]) || [], st.settings, false, 'me');
        }
      });
    }
  } else {
    document.body.classList.remove('mode-3d');
    if (appState.table3d) appState.table3d.setActive(false);
  }
  updateTopbarLocale(name);
}

function showToast(text, tone = 'info', ms = 2200, iconName = null) {
  const el = $('toast');
  el.innerHTML = `${iconName ? icon(iconName, 16) : ''}<span>${text}</span>`;
  el.className = `toast show ${tone}`;
  clearTimeout(appState.toastTimer);
  appState.toastTimer = setTimeout(() => {
    el.classList.remove('show');
  }, ms);
}

function showEntryError(msg) {
  const el = $('entry-error');
  if (!msg) {
    el.classList.remove('show');
    el.textContent = '';
    return;
  }
  el.textContent = msg;
  el.classList.add('show');
}

function initAtmosphere() {
  const back = $('snow-layer-back');
  const front = $('snow-layer-front');
  for (let i = 0; i < 24; i += 1) {
    const f = document.createElement('span');
    f.className = 'snowflake';
    const size = 2.5 + Math.random() * 4.5;
    f.style.width = `${size}px`;
    f.style.height = `${size}px`;
    f.style.left = `${Math.random() * 100}%`;
    f.style.animationDuration = `${8 + Math.random() * 9}s`;
    f.style.animationDelay = `${-Math.random() * 12}s`;
    back.appendChild(f);
  }
  for (let i = 0; i < 12; i += 1) {
    const f = document.createElement('span');
    f.className = 'snowflake';
    const size = 5 + Math.random() * 4.5;
    f.style.width = `${size}px`;
    f.style.height = `${size}px`;
    f.style.left = `${Math.random() * 100}%`;
    f.style.animationDuration = `${5.5 + Math.random() * 5}s`;
    f.style.animationDelay = `${-Math.random() * 10}s`;
    front.appendChild(f);
  }

  // Лёгкий параллакс дальнего фона сцены при движении мыши (для входа, лобби и финала)
  window.addEventListener('pointermove', (e) => {
    if (window.innerWidth <= 720) return;
    if (appState.currentScreen === 'game' && appState.table3d) return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1;  // -1..1
    const ny = (e.clientY / window.innerHeight) * 2 - 1; // -1..1
    document.documentElement.style.setProperty('--bg-px', `${(-nx * 14).toFixed(1)}px`);
    document.documentElement.style.setProperty('--bg-py', `${(-ny * 10).toFixed(1)}px`);
  });
}

function updateMuteBtn(en = isEnglishScreen(appState.currentScreen)) {
  const m = isMuted();
  const label = en ? (m ? 'Muted' : 'Sound') : (m ? 'Без звука' : 'Звук');
  $('btn-mute').innerHTML = `${icon(m ? 'soundOff' : 'soundOn', 15)}<span>${label}</span>`;
}

function getPack(packId) {
  return PACKS.find((p) => p.id === packId);
}

function preloadPackImages(packIds) {
  const allowed = new Set(packIds);
  CARDS.filter((c) => allowed.has(c.packId) && c.cardType === 'image' && c.hasImage).forEach((c) => {
    const img = new Image();
    img.src = c.image;
  });
}

function renderCardArt(container, card, compact = false) {
  container.innerHTML = '';
  const fallback = document.createElement('div');
  fallback.className = 'card-fallback-emblem';
  const ring = document.createElement('div');
  ring.className = 'emblem-ring';
  if (compact) {
    ring.style.width = '58px';
    ring.style.height = '58px';
  }
  ring.innerHTML = icon(cardEmblemName(card), compact ? 28 : 34);
  fallback.appendChild(ring);
  if (!compact && card.cardType === 'image') {
    const lbl = document.createElement('div');
    lbl.className = 'emblem-label';
    lbl.textContent = card.en;
    fallback.appendChild(lbl);
  }
  container.appendChild(fallback);

  if (card.cardType === 'image' && card.hasImage) {
    const img = new Image();
    img.alt = card.en;
    img.src = card.image;
    img.onload = () => {
      if (container.contains(fallback)) {
        container.replaceChildren(img);
      }
    };
  }
}

function buildPlayingCardEl(card, settings, matched, animateFlip) {
  const pack = getPack(card.packId);
  const shortName = pack ? pack.shortTitle : card.packId;
  const packIconName = pack ? pack.iconName : 'star';

  // Определяем, показывать карточку как чистую картинку или как слово
  const showAsPureImage =
    settings.format === 'fun' ||
    (settings.cardView === 'combined' && card.cardType === 'image');
  const showAsWordAndImage =
    settings.format === 'study' && settings.cardView === 'word-image';

  const el = document.createElement('div');
  el.className = `playing-card pack-${card.packId} ${showAsPureImage ? 'type-image' : showAsWordAndImage ? 'type-mixed' : 'type-word'}${matched ? ' matched-glow' : ''}${animateFlip ? ' flip-in' : ''}`;

  const pill = document.createElement('div');
  pill.className = 'card-universe-pill';
  pill.innerHTML = `${icon(packIconName, 11)}<span>${shortName}</span>`;

  if (showAsPureImage) {
    const artWrap = document.createElement('div');
    artWrap.className = 'card-art-wrap';
    renderCardArt(artWrap, card);
    el.append(pill, artWrap);
  } else if (showAsWordAndImage) {
    el.appendChild(pill);
    const artWrap = document.createElement('div');
    artWrap.className = 'card-art-wrap';
    renderCardArt(artWrap, card);
    el.appendChild(artWrap);
    const cap = document.createElement('div');
    cap.className = 'card-caption';
    cap.textContent = card.en;
    el.appendChild(cap);
  } else {
    el.appendChild(pill);
    const body = document.createElement('div');
    body.className = 'card-word-body';
    const word = document.createElement('div');
    word.className = 'card-word-en';
    word.textContent = card.en;
    const tag = document.createElement('span');
    tag.className = 'card-word-tag';
    tag.innerHTML = `${icon('book', 11)}<span>${card.level} • WORD</span>`;
    body.append(word, tag);
    el.appendChild(body);
  }

  return el;
}

// =========================================================
// ЛОББИ (на русском языке — настройки для учителя)
// =========================================================
function renderLobby(room) {
  const meta = room.meta || {};
  const settings = { ...DEFAULT_SETTINGS, ...(meta.settings || {}) };
  const players = room.players || {};
  const host = isHost();

  $('lobby-code').textContent = appState.roomCode;
  $('btn-add-bot').style.display =
    typeof appState.backend.addBot === 'function' && host && !players.p2 ? '' : 'none';

  ['p1', 'p2'].forEach((s) => {
    const p = players[s];
    const slotEl = $(`slot-${s}`);
    const dotEl = $(`dot-${s}`);
    const nameEl = $(`name-${s}`);
    slotEl.classList.toggle('filled', Boolean(p));
    dotEl.classList.toggle('online', Boolean(p && p.online));
    if (p) {
      nameEl.innerHTML = `${p.name}${p.isBot ? ` ${icon('bot', 15)}` : ''}${s === appState.slot ? ' (вы)' : ''}`;
    } else {
      nameEl.textContent = s === 'p1' ? 'Ожидание…' : 'Ждём соперника…';
    }
  });

  document.querySelectorAll('[data-setting]').forEach((btn) => {
    const key = btn.dataset.setting;
    const rawVal = btn.dataset.value;
    const val = key === 'deckSize'
      ? Number(rawVal)
      : key === 'pauseOnMatch'
        ? rawVal === 'true'
        : rawVal;
    btn.classList.toggle('active', settings[key] === val);
    btn.disabled = !host;
  });

  $('study-settings').classList.toggle('hidden', settings.format !== 'study');

  const cardViewHintEl = $('card-view-hint');
  if (cardViewHintEl) {
    const hints = {
      combined: 'Половина карт — чистые картинки (SNAP без проверки), половина — слова и фразы (с проверкой перевода).',
      'word-only': 'Все карты — только английские слова и фразы. Проверка перевода на каждом SNAP.',
      'word-image': 'На каждой карте сразу рисунок и подпись (подсказка для A1). Проверка перевода на каждом SNAP.',
    };
    cardViewHintEl.textContent = hints[settings.cardView] || hints.combined;
  }

  const packGrid = $('pack-grid');
  packGrid.innerHTML = '';
  PACKS.forEach((pack) => {
    const active = settings.packIds.includes(pack.id);
    const card = document.createElement('div');
    card.className = `pack-card${active ? ' active' : ''}${pack.isLocked ? ' locked' : ''}`;
    card.innerHTML = `
      <span class="pack-badge">${icon(pack.iconName, 20)}</span>
      <div>
        <div class="pack-title">${pack.title}${pack.isLocked ? ` ${icon('lock', 14)}` : ''}</div>
        <div class="pack-sub">${pack.description}</div>
      </div>
    `;
    if (host && !pack.isLocked) {
      card.addEventListener('click', () => {
        const nextIds = active
          ? settings.packIds.filter((id) => id !== pack.id)
          : [...settings.packIds, pack.id];
        if (nextIds.length === 0) {
          showToast('Нужно оставить хотя бы один набор!', 'danger', 1800, 'cross');
          return;
        }
        appState.backend.updateSettings(appState.roomCode, { ...settings, packIds: nextIds });
      });
    }
    packGrid.appendChild(card);
  });

  const bothJoined = Boolean(players.p1 && players.p2);
  const startBtn = $('btn-start');
  startBtn.disabled = !host || !bothJoined;
  if (!host) {
    startBtn.innerHTML = `${icon('clock', 17)}<span>Ждём, пока Хост начнёт игру</span>`;
    $('lobby-note').style.display = '';
    $('lobby-note').textContent = 'Настройки меняет Хост (Учитель). Они обновятся здесь автоматически.';
  } else if (!bothJoined) {
    startBtn.innerHTML = `${icon('clock', 17)}<span>Ждём второго игрока…</span>`;
    $('lobby-note').style.display = '';
    $('lobby-note').textContent =
      appState.backend.mode === 'demo'
        ? 'Демо-режим: скопируй ссылку во 2-ю вкладку браузера или нажми «С ботом» сверху.'
        : 'Отправь ссылку-приглашение ученику или нажми «С ботом», чтобы потренироваться одному.';
  } else {
    startBtn.innerHTML = `${icon('play', 17)}<span>Начать игру</span>`;
    $('lobby-note').textContent = '';
    $('lobby-note').style.display = 'none';
  }
}

// =========================================================
// ИГРОВОЙ ПРОЦЕСС (полностью на английском языке!)
// Русский только для перевода слова внутри проверки.
// =========================================================
function handleEventFeedback(state) {
  const ev = state.lastEvent;
  if (!ev) return;
  const key = `${ev.type}_${ev.ts}_${ev.by || ''}`;
  if (key === appState.lastEventKey) return;
  appState.lastEventKey = key;

  const players = appState.room?.players || {};
  const actorName = ev.by && players[ev.by] ? players[ev.by].name : 'Player';

  if (ev.type === 'flip') {
    playFlip();
  } else if (ev.type === 'recycle-flip') {
    playShuffle();
    showToast(`${actorName}: pile shuffled back into deck!`, 'info', 1800, 'refresh');
  } else if (ev.type === 'false-snap') {
    playSnapFalse();
    if (appState.table3d) {
      appState.table3d.shake();
    } else {
      const fb = $('fallback-arena');
      if (fb) {
        fb.classList.remove('shake');
        void fb.offsetWidth;
        fb.classList.add('shake');
      }
    }
    showToast(
      `False SNAP! (${actorName})${ev.gaveCard ? ' — -1 card & 1.5s pause' : ' — 1.5s pause'}`,
      'danger',
      2200,
      'cross'
    );
  } else if (ev.type === 'snap-win') {
    playSnapWin();
    showToast(`SNAP! ${actorName} takes ${ev.count} cards!`, 'success', 2000, 'bolt');
  } else if (ev.type === 'snap-win-quiz') {
    playSnapWin();
  } else if (ev.type === 'quiz-correct') {
    playQuizCorrect();
    showToast(`${actorName}: +1 star for correct translation!`, 'success', 1900, 'starFill');
  } else if (ev.type === 'quiz-wrong' || ev.type === 'quiz-timeout') {
    playQuizWrong();
  }
}

function renderGame(room) {
  const state = room.state;
  if (!state) return;
  const players = room.players || {};
  const me = appState.slot;
  const opp = oppSlot();

  handleEventFeedback(state);

  const meDeck = (state.decks && state.decks[me]) || [];
  const oppDeck = (state.decks && state.decks[opp]) || [];
  const mePile = (state.piles && state.piles[me]) || [];
  const oppPile = (state.piles && state.piles[opp]) || [];
  const meStats = state.stats[me];
  const oppStats = state.stats[opp];
  const isStudy = state.settings.format === 'study';

  const mePlayer = players[me] || { name: 'You' };
  const oppPlayer = players[opp] || { name: 'Opponent', online: false };

  $('me-name').textContent = mePlayer.name;
  $('me-avatar').textContent = (mePlayer.name[0] || 'Y').toUpperCase();
  $('me-stats').innerHTML = `Cards: ${meDeck.length + mePile.length} • SNAP: ${meStats.snaps}${isStudy ? ` • ${icon('starFill', 12)} ${meStats.stars}` : ''}`;

  $('opp-name').innerHTML = `${oppPlayer.name}${oppPlayer.isBot ? ` ${icon('bot', 14)}` : ''}${oppPlayer.online === false ? ' (offline)' : ''}`;
  $('opp-avatar').textContent = (oppPlayer.name[0] || 'O').toUpperCase();
  $('opp-stats').innerHTML = `Cards: ${oppDeck.length + oppPile.length} • SNAP: ${oppStats.snaps}${isStudy ? ` • ${icon('starFill', 12)} ${oppStats.stars}` : ''}`;

  $('opp-deck-count').textContent = `${oppDeck.length}`;
  $('me-deck-count').textContent = `${meDeck.length} ${meDeck.length === 1 ? 'card' : 'cards'}`;
  $('opp-pile-label').textContent = oppPlayer.name;
  $('me-pile-label').textContent = mePlayer.name;
  const potCount = mePile.length + oppPile.length;
  $('bank-pill').textContent = `Pot: ${potCount} ${potCount === 1 ? 'card' : 'cards'}`;

  const matchPaused = Boolean(state.settings?.pauseOnMatch) && isMatch(state);
  const myTurn = state.turnSlot === me && !state.quiz;
  $('me-badge').classList.toggle('turn', myTurn && !matchPaused);
  $('opp-badge').classList.toggle('turn', state.turnSlot === opp && !state.quiz && !matchPaused);

  const turnPill = $('turn-pill');
  if (state.quiz) {
    turnPill.innerHTML = `${icon('book', 13)}<span>Word check…</span>`;
    turnPill.className = 'turn-pill waiting';
  } else if (matchPaused) {
    turnPill.innerHTML = `${icon('snapCrest', 13)}<span>Press SNAP!</span>`;
    turnPill.className = 'turn-pill';
  } else if (myTurn) {
    turnPill.innerHTML = `${icon('sparkle', 13)}<span>Your turn!</span>`;
    turnPill.className = 'turn-pill';
  } else {
    turnPill.innerHTML = `${icon('clock', 13)}<span>${oppPlayer.name}'s turn</span>`;
    turnPill.className = 'turn-pill waiting';
  }

  $('btn-flip').disabled = !myTurn || matchPaused || (meDeck.length === 0 && mePile.length === 0);
  $('btn-flip').classList.toggle('ready', myTurn && !matchPaused);
  const deckSub = $('me-deck-sub');
  if (deckSub) deckSub.textContent = matchPaused ? 'Press SNAP! first' : 'Click to flip';

  if (appState.table3d) {
    appState.table3d.syncGameState(state, me);
  } else {
    renderPile($('opp-pile'), oppPile, state.settings, false, 'opp');
    renderPile($('me-pile'), mePile, state.settings, false, 'me');
  }

  updateSnapButton(state);
  renderQuiz(state, players);
  maybeScheduleBot(room);
}

function renderPile(container, pile, settings, matched, side) {
  const top = pile.length > 0 ? pile[pile.length - 1] : null;
  const prevId = appState.lastPileIds[side];
  const newId = top ? top.uid || top.id : null;
  const changed = newId !== prevId;
  appState.lastPileIds[side] = newId;

  if (!top) {
    container.innerHTML = '<span class="empty-slot-text">Empty</span>';
    return;
  }

  if (changed || container.querySelector('.playing-card') === null) {
    container.innerHTML = '';
    container.appendChild(buildPlayingCardEl(top, settings, matched, changed));
  } else {
    const cardEl = container.querySelector('.playing-card');
    if (cardEl) cardEl.classList.toggle('matched-glow', matched);
  }

  let badge = container.querySelector('.pile-count');
  if (!badge) {
    badge = document.createElement('span');
    badge.className = 'pile-count';
    container.appendChild(badge);
  }
  badge.textContent = String(pile.length);
}

function updateSnapButton(state) {
  clearInterval(appState.penaltyTimer);
  const btn = $('btn-snap');
  const me = appState.slot;
  const penaltyUntil = state.penalty?.[me] || 0;

  const tick = () => {
    const remaining = penaltyUntil - Date.now();
    if (state.quiz) {
      btn.disabled = true;
      btn.classList.add('locked');
      btn.innerHTML = `<span class="snap-emblem">${icon('clock', 18)}</span><span class="snap-label">PAUSE</span>`;
      return;
    }
    if (remaining > 0) {
      btn.disabled = true;
      btn.classList.add('locked');
      btn.innerHTML = `<span class="snap-emblem">${icon('clock', 18)}</span><span class="snap-label">WAIT ${(remaining / 1000).toFixed(1)}s</span>`;
    } else {
      btn.disabled = false;
      btn.classList.remove('locked');
      btn.innerHTML = `<span class="snap-emblem">${icon('snapCrest', 24)}</span><span class="snap-label">SNAP!</span>`;
      clearInterval(appState.penaltyTimer);
    }
  };
  tick();
  if (penaltyUntil > Date.now() && !state.quiz) {
    appState.penaltyTimer = setInterval(tick, 100);
  }
}

function renderQuiz(state, players) {
  const overlay = $('overlay-quiz');
  clearInterval(appState.quizTimer);
  clearTimeout(appState.quizAutoCloseTimer);

  const quiz = state.quiz;
  if (!quiz) {
    overlay.classList.remove('active');
    return;
  }
  overlay.classList.add('active');

  const winnerName = players[quiz.claimedBy]?.name || 'Player';
  $('quiz-winner-badge').innerHTML = `${icon('snapCrest', 14)}<span>${winnerName} snapped first!</span>`;
  // Иллюстрацию в проверке перевода показываем ТОЛЬКО в режиме «Слова с картинками» и только если есть настоящее фото (без SVG-заглушек!)
  const quizArtEl = $('quiz-art');
  const showQuizPhoto = state.settings?.cardView === 'word-image' && quiz.card?.cardType === 'image' && Boolean(quiz.card?.hasImage);
  if (showQuizPhoto) {
    quizArtEl.style.display = '';
    renderCardArt(quizArtEl, quiz.card, true);
  } else {
    quizArtEl.style.display = 'none';
    quizArtEl.innerHTML = '';
  }
  $('quiz-word').textContent = quiz.card.en;

  // Русский перевод показывается ТОЛЬКО здесь — для проверки ученика!
  const transEl = $('quiz-translation');
  if (quiz.showRu) {
    transEl.style.display = '';
    transEl.textContent = `${quiz.card.en} → ${quiz.card.ru}`;
  } else {
    transEl.style.display = 'none';
  }

  const timerWrap = $('quiz-timer-wrap');
  const optsWrap = $('quiz-options');
  const controls = $('quiz-controls');
  const waitNote = $('quiz-wait-note');
  controls.innerHTML = '';
  optsWrap.innerHTML = '';
  waitNote.style.display = 'none';

  const host = isHost();
  const isClaimer = appState.slot === quiz.claimedBy;

  if (quiz.type === 'oral') {
    timerWrap.style.display = 'none';
    optsWrap.style.display = 'none';
    $('quiz-question').textContent = quiz.resolved
      ? 'Correct translation:'
      : 'Say the translation out loud (or in chat)!';

    if (host) {
      if (!quiz.resolved) {
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'btn btn-ghost full';
        toggleBtn.innerHTML = `${icon('refresh', 16)}<span>${quiz.showRu ? 'Hide translation (EN)' : 'Show translation (RU)'}</span>`;
        toggleBtn.onclick = async () => {
          const res = toggleQuizLanguage(state, true);
          if (res.ok) await appState.backend.updateState(appState.roomCode, res.state);
        };
        controls.appendChild(toggleBtn);

        const okBtn = document.createElement('button');
        okBtn.type = 'button';
        okBtn.className = 'btn btn-success';
        okBtn.style.flex = '1';
        okBtn.innerHTML = `${icon('check', 16)}<span>Correct (+1)</span>`;
        okBtn.onclick = async () => {
          const res = resolveOralQuiz(state, true, true);
          if (res.ok) {
            await appState.backend.clearSnapClaim(appState.roomCode);
            await appState.backend.updateState(appState.roomCode, res.state);
          }
        };

        const badBtn = document.createElement('button');
        badBtn.type = 'button';
        badBtn.className = 'btn btn-danger';
        badBtn.style.flex = '1';
        badBtn.innerHTML = `${icon('cross', 16)}<span>Incorrect</span>`;
        badBtn.onclick = async () => {
          const res = resolveOralQuiz(state, false, true);
          if (res.ok) await appState.backend.updateState(appState.roomCode, res.state);
        };
        controls.append(okBtn, badBtn);
      } else {
        const contBtn = document.createElement('button');
        contBtn.type = 'button';
        contBtn.className = 'btn btn-gold full';
        contBtn.innerHTML = `${icon('play', 16)}<span>Continue</span>`;
        contBtn.onclick = async () => {
          await appState.backend.clearSnapClaim(appState.roomCode);
          await appState.backend.updateState(appState.roomCode, closeQuiz(state));
        };
        controls.appendChild(contBtn);
      }
    } else {
      waitNote.style.display = '';
      waitNote.textContent = quiz.resolved
        ? 'Remember this word! Waiting for the host to continue.'
        : 'The host is checking your translation.';
    }
  } else {
    optsWrap.style.display = 'grid';
    $('quiz-question').textContent = quiz.resolved
      ? quiz.isCorrect
        ? 'Correct! +1 star!'
        : quiz.timedOut
          ? "Time's up! Check the translation:"
          : 'Not quite! Check the translation:'
      : 'Pick the correct translation in 10 seconds:';

    quiz.options.forEach((opt) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'quiz-opt-btn';
      b.textContent = opt;
      if (quiz.resolved) {
        b.disabled = true;
        if (opt === quiz.card.ru) b.classList.add('correct');
        else if (opt === quiz.chosenRu && !quiz.isCorrect) b.classList.add('wrong');
      } else if (!isClaimer) {
        b.disabled = true;
      } else {
        b.onclick = async () => {
          const res = resolveChoiceQuiz(state, opt, false, appState.slot);
          if (res.ok) await appState.backend.updateState(appState.roomCode, res.state);
        };
      }
      optsWrap.appendChild(b);
    });

    if (!quiz.resolved) {
      timerWrap.style.display = '';
      const fill = $('quiz-timer-fill');
      const tick = async () => {
        const elapsed = Date.now() - (quiz.startedAt || Date.now());
        const pct = Math.max(0, 100 - (elapsed / CHOICE_TIMER_MS) * 100);
        fill.style.width = `${pct}%`;
        if (elapsed >= CHOICE_TIMER_MS) {
          clearInterval(appState.quizTimer);
          if (isClaimer || (host && players[quiz.claimedBy]?.isBot)) {
            const res = resolveChoiceQuiz(state, null, true, quiz.claimedBy);
            if (res.ok) await appState.backend.updateState(appState.roomCode, res.state);
          }
        }
      };
      tick();
      appState.quizTimer = setInterval(tick, 100);
      if (!isClaimer) {
        waitNote.style.display = '';
        waitNote.textContent = `${winnerName} is choosing an answer…`;
      }
    } else {
      timerWrap.style.display = 'none';
      const contBtn = document.createElement('button');
      contBtn.type = 'button';
      contBtn.className = 'btn btn-gold full';
      contBtn.innerHTML = `${icon('play', 16)}<span>Continue</span>`;
      const finishQuiz = async () => {
        await appState.backend.clearSnapClaim(appState.roomCode);
        await appState.backend.updateState(appState.roomCode, closeQuiz(state));
      };
      contBtn.onclick = finishQuiz;
      if (isClaimer || host) {
        controls.appendChild(contBtn);
        if (quiz.isCorrect) {
          appState.quizAutoCloseTimer = setTimeout(finishQuiz, 1600);
        }
      }
    }
  }
}

function renderFinish(room) {
  $('overlay-quiz').classList.remove('active');
  const state = room.state;
  const players = room.players || {};
  if (!state) return;

  const p1 = players.p1 || { name: 'Player 1' };
  const p2 = players.p2 || { name: 'Player 2' };
  const p1Cards = (state.decks?.p1 || []).length + (state.piles?.p1 || []).length;
  const p2Cards = (state.decks?.p2 || []).length + (state.piles?.p2 || []).length;

  if (state.winner === 'draw') {
    $('finish-title').textContent = "It's a Draw!";
    $('finish-sub').textContent = 'Both players did wonderfully!';
  } else {
    const winPlayer = state.winner === 'p1' ? p1 : p2;
    $('finish-title').textContent = `${winPlayer.name} Wins!`;
    $('finish-sub').textContent =
      state.winner === appState.slot ? 'Sharp eyes and quick hands!' : 'Great holiday match! Ready for a rematch?';
  }

  $('stat-p1').classList.toggle('winner', state.winner === 'p1');
  $('stat-p2').classList.toggle('winner', state.winner === 'p2');
  $('stat-p1-name').textContent = p1.name;
  $('stat-p2-name').textContent = p2.name;

  const isStudy = state.settings.format === 'study';
  const statHtml = (cardsCount, s) => `
    <div class="stat-line">Cards left: <strong>${cardsCount}</strong></div>
    <div class="stat-line">Valid SNAPs: <strong>${s.snaps}</strong></div>
    <div class="stat-line">False SNAPs: <strong>${s.falseSnaps}</strong></div>
    ${isStudy ? `<div class="stat-line">Stars: <strong>${icon('starFill', 12)} ${s.stars}</strong></div>` : ''}
  `;
  $('stat-p1-body').innerHTML = statHtml(p1Cards, state.stats.p1);
  $('stat-p2-body').innerHTML = statHtml(p2Cards, state.stats.p2);

  $('btn-rematch').style.display = isHost() ? '' : 'none';
  $('btn-back-lobby').style.display = isHost() ? '' : 'none';
}

function maybeScheduleBot(room) {
  clearTimeout(appState.botTimer);
  if (!isHost()) return;
  const bot = room.players?.p2;
  const state = room.state;
  if (!bot?.isBot || !state || state.winner) return;

  if (state.quiz && state.quiz.type === 'choice' && state.quiz.claimedBy === 'p2' && !state.quiz.resolved) {
    appState.botTimer = setTimeout(async () => {
      const pick = Math.random() < 0.7 ? state.quiz.card.ru : state.quiz.options[0];
      const res = resolveChoiceQuiz(state, pick, false, 'p2');
      if (res.ok) await appState.backend.updateState(appState.roomCode, res.state);
    }, 1500);
    return;
  }
  if (state.quiz) return;

  if (isMatch(state) && Date.now() >= (state.penalty?.p2 || 0)) {
    appState.botTimer = setTimeout(async () => {
      const claim = await appState.backend.claimSnap(appState.roomCode, 'p2', 'valid');
      if (!claim.won) return;
      const res = applySnap(state, 'p2', Date.now(), Math.random, CARDS);
      if (res.ok) {
        if (!res.state.quiz) await appState.backend.clearSnapClaim(appState.roomCode);
        await appState.backend.updateState(appState.roomCode, res.state);
      } else {
        await appState.backend.clearSnapClaim(appState.roomCode);
      }
    }, 1650 + Math.random() * 900);
    return;
  }

  if (state.turnSlot === 'p2') {
    appState.botTimer = setTimeout(async () => {
      const res = flipTopCard(state, 'p2', Date.now());
      if (res.ok) await appState.backend.updateState(appState.roomCode, res.state);
    }, 950 + Math.random() * 450);
  }
}

function handleRoomUpdate(room) {
  appState.room = room;
  if (!room) {
    showScreen('entry');
    showEntryError('Комната была закрыта.');
    return;
  }
  const status = room.meta?.status || 'lobby';
  if (status === 'lobby') {
    showScreen('lobby');
    $('overlay-quiz').classList.remove('active');
    renderLobby(room);
  } else if (status === 'playing') {
    showScreen('game');
    renderGame(room);
  } else if (status === 'finished') {
    showScreen('finish');
    renderFinish(room);
  }
}

async function enterRoom(code, slot) {
  if (appState.unsub) appState.unsub();
  appState.roomCode = code;
  appState.slot = slot;
  appState.lastEventKey = null;
  appState.lastPileIds = { opp: null, me: null };
  appState.unsub = appState.backend.subscribeRoom(code, handleRoomUpdate);
  const url = new URL(window.location.href);
  url.searchParams.set('room', code);
  window.history.replaceState({}, '', url.toString());
}

async function doFlip() {
  if (appState.pendingAction || !appState.room?.state) return;
  const res = flipTopCard(appState.room.state, appState.slot, Date.now());
  if (!res.ok) return;
  appState.pendingAction = true;
  try {
    await appState.backend.updateState(appState.roomCode, res.state);
  } finally {
    appState.pendingAction = false;
  }
}

async function doSnap() {
  if (appState.pendingAction || !appState.room?.state) return;
  const state = appState.room.state;
  if (state.quiz || Date.now() < (state.penalty?.[appState.slot] || 0)) return;
  appState.pendingAction = true;
  try {
    if (isMatch(state)) {
      const claim = await appState.backend.claimSnap(appState.roomCode, appState.slot, 'valid');
      if (!claim.won) {
        showToast('Opponent snapped just a fraction faster!', 'info', 1400, 'clock');
        return;
      }
      const res = applySnap(state, appState.slot, Date.now(), Math.random, CARDS);
      if (res.ok) {
        if (!res.state.quiz) await appState.backend.clearSnapClaim(appState.roomCode);
        await appState.backend.updateState(appState.roomCode, res.state);
      } else {
        await appState.backend.clearSnapClaim(appState.roomCode);
      }
    } else {
      const res = applySnap(state, appState.slot, Date.now(), Math.random, CARDS);
      if (res.ok) {
        await appState.backend.updateState(appState.roomCode, res.state);
      }
    }
  } finally {
    appState.pendingAction = false;
  }
}

async function startMatch() {
  const settings = { ...DEFAULT_SETTINGS, ...(appState.room?.meta?.settings || {}) };
  preloadPackImages(settings.packIds);
  const initialState = createInitialState(settings, CARDS);
  if (initialState.usedFallback) {
    showToast('Added extra cards from nearby levels to fill the deck.', 'info', 2600, 'cards');
  }
  await appState.backend.startGame(appState.roomCode, initialState);
}

function copyText(text, successMsg) {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(
      () => showToast(successMsg, 'success', 1800, 'check'),
      () => showToast(text, 'info', 3000)
    );
  } else {
    showToast(text, 'info', 3000);
  }
}

async function boot() {
  hydrateStaticIcons();
  initAtmosphere();

  appState.backend = await createBackend();
  const isDemo = appState.backend.mode === 'demo';
  updateTopbarLocale('entry');
  $('mode-hint').textContent = isDemo
    ? 'Сейчас включён встроенный демо-режим: можно играть с ботом или в двух вкладках этого браузера. Как подключить общий онлайн через Firebase — написано в README.md.'
    : 'Онлайн подключён через Firebase: отправь ссылку-приглашение ученику или коллеге!';

  const savedAlias = loadSavedName();
  $('input-name').value = WINTER_ALIASES.includes(savedAlias) ? savedAlias : pickRandomAlias();
  saveName($('input-name').value);
  const randBtn = $('btn-rand-alias');
  const rollAlias = () => {
    const next = pickRandomAlias($('input-name').value);
    $('input-name').value = next;
    saveName(next);
  };
  if (randBtn) randBtn.onclick = rollAlias;
  $('input-name').onclick = rollAlias;
  const urlCode = new URLSearchParams(window.location.search).get('room');
  if (urlCode) {
    $('input-code').value = urlCode.toUpperCase().slice(0, 6);
  }

  $('btn-mute').onclick = () => {
    setMuted(!isMuted());
    updateMuteBtn();
  };

  $('btn-create').onclick = async () => {
    showEntryError('');
    const name = WINTER_ALIASES.includes($('input-name').value.trim())
      ? $('input-name').value.trim()
      : pickRandomAlias();
    $('input-name').value = name;
    saveName(name);
    try {
      const { code, slot } = await appState.backend.createRoom(name);
      await enterRoom(code, slot);
    } catch (err) {
      showEntryError(err.message);
    }
  };

  $('btn-join').onclick = async () => {
    showEntryError('');
    const name = WINTER_ALIASES.includes($('input-name').value.trim())
      ? $('input-name').value.trim()
      : pickRandomAlias();
    $('input-name').value = name;
    const code = $('input-code').value.trim().toUpperCase();
    if (code.length < 4) {
      showEntryError('Введи 4-значный код комнаты.');
      $('input-code').focus();
      return;
    }
    saveName(name);
    try {
      const res = await appState.backend.joinRoom(code, name);
      await enterRoom(res.code, res.slot);
    } catch (err) {
      showEntryError(err.message);
    }
  };

  $('btn-copy-link').onclick = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('room', appState.roomCode);
    copyText(url.toString(), 'Ссылка-приглашение скопирована!');
  };

  $('btn-copy-code').onclick = () => {
    copyText(appState.roomCode, `Код ${appState.roomCode} скопирован!`);
  };

  $('btn-add-bot').onclick = async () => {
    if (appState.backend.addBot) {
      await appState.backend.addBot(appState.roomCode, 'Snowman Bot');
      showToast('Snowman Bot joined the table!', 'success', 1800, 'bot');
    }
  };

  document.querySelectorAll('[data-setting]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!isHost() || !appState.room) return;
      const key = btn.dataset.setting;
      const val = key === 'deckSize'
        ? Number(btn.dataset.value)
        : key === 'pauseOnMatch'
          ? btn.dataset.value === 'true'
          : btn.dataset.value;
      const next = { ...DEFAULT_SETTINGS, ...(appState.room.meta?.settings || {}), [key]: val };
      appState.backend.updateSettings(appState.roomCode, next);
    });
  });

  $('btn-start').onclick = startMatch;
  $('btn-rematch').onclick = startMatch;
  $('btn-back-lobby').onclick = () => appState.backend.finishToLobby(appState.roomCode);

  $('btn-host-finish').onclick = async () => {
    if (!isHost() || !appState.room?.state) return;
    await appState.backend.updateState(appState.roomCode, finishByHost(appState.room.state));
  };

  $('btn-leave').onclick = async () => {
    clearTimeout(appState.botTimer);
    clearInterval(appState.penaltyTimer);
    clearInterval(appState.quizTimer);
    if (appState.unsub) appState.unsub();
    appState.unsub = null;
    await appState.backend.disconnect();
    clearSession();
    appState.roomCode = null;
    appState.slot = null;
    appState.room = null;
    $('overlay-quiz').classList.remove('active');
    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.toString());
    showScreen('entry');
  };

  $('btn-flip').onclick = doFlip;
  $('btn-snap').onclick = doSnap;

  function syncRadioUI(st = getRadioState()) {
    const pct = Math.round(st.volume * 100);
    $('radio-widget').classList.toggle('playing', st.playing);
    $('radio-track-name').textContent = st.loading ? 'Live…' : st.track.title;
    $('radio-track-name').title = st.track.title;
    $('radio-toggle-icon').innerHTML = icon(st.playing ? 'pause' : 'music', 15);
    $('radio-volume').value = String(pct);
    const pctEl = $('radio-vol-pct');
    if (pctEl) pctEl.textContent = `${pct}%`;
    if (st.fallbackNotice) {
      showToast('Stream unavailable — switched to built-in Music Box', 'info', 2600, 'music');
    }
  }
  setRadioListener(syncRadioUI);
  syncRadioUI();

  $('btn-radio-toggle').onclick = () => {
    toggleRadio();
    syncRadioUI();
  };
  $('btn-radio-next').onclick = () => {
    nextRadioTrack();
    syncRadioUI();
  };
  $('radio-volume').addEventListener('input', (e) => {
    const pct = Math.round(Number(e.target.value));
    setRadioVolume(pct / 100);
    const pctEl = $('radio-vol-pct');
    if (pctEl) pctEl.textContent = `${pct}%`;
  });

  // Модалка обратной связи для учителей и коллег
  let fbType = 'idea';
  let fbRating = 5;

  function syncFbStars() {
    document.querySelectorAll('[data-fb-star]').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.fbStar) <= fbRating);
    });
  }

  function updateFbExportBtn() {
    let list = [];
    try { list = JSON.parse(localStorage.getItem('winter_snap_feedback') || '[]'); } catch { list = []; }
    $('btn-fb-export').style.display = list.length > 0 && appState.backend?.mode === 'demo' ? '' : 'none';
  }

  function openFeedbackModal() {
    const en = isEnglishScreen(appState.currentScreen);
    $('fb-title').textContent = en ? 'Send Feedback' : 'Оставить фидбэк';
    $('fb-sub').textContent = en
      ? 'Share a review, report a bug, or suggest new holiday packs & lesson ideas!'
      : 'Поделитесь впечатлением, найдите ошибку или предложите новую тему / механику для уроков!';
    const privEl = $('fb-privacy');
    if (privEl) {
      privEl.textContent = en
        ? '100% anonymous: do not enter names, emails, phone numbers, or social handles.'
        : 'Полностью анонимно: не указывайте имена, телефоны, почту или соцсети.';
    }
    $('fb-message').placeholder = en
      ? 'Describe your idea or issue (no personal data)'
      : 'Опишите идею или ошибку (без личных данных)';
    $('btn-fb-submit-label').textContent = en ? 'Send' : 'Отправить';
    $('fb-error').classList.remove('show');
    $('fb-error').textContent = '';
    syncFbStars();
    updateFbExportBtn();
    $('overlay-feedback').classList.add('active');
    $('fb-message').focus();
  }

  function closeFeedbackModal() {
    $('overlay-feedback').classList.remove('active');
  }

  $('btn-feedback').onclick = openFeedbackModal;
  $('btn-fb-close').onclick = closeFeedbackModal;
  $('overlay-feedback').addEventListener('click', (e) => {
    if (e.target === $('overlay-feedback')) closeFeedbackModal();
  });

  document.querySelectorAll('[data-fb-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      fbType = btn.dataset.fbType;
      document.querySelectorAll('[data-fb-type]').forEach((b) => {
        b.classList.toggle('active', b === btn);
      });
    });
  });

  document.querySelectorAll('[data-fb-star]').forEach((btn) => {
    btn.addEventListener('click', () => {
      fbRating = Number(btn.dataset.fbStar);
      syncFbStars();
    });
  });

  $('btn-fb-submit').onclick = async () => {
    const message = $('fb-message').value.trim();
    const en = isEnglishScreen(appState.currentScreen);
    if (message.length < 3) {
      $('fb-error').textContent = en ? 'Please write a short message first.' : 'Пожалуйста, напишите пару слов.';
      $('fb-error').classList.add('show');
      $('fb-message').focus();
      return;
    }
    $('fb-error').classList.remove('show');
    const entry = {
      type: fbType,
      rating: fbRating,
      message: message.slice(0, 1000),
      screen: appState.currentScreen,
    };
    try {
      const res = await appState.backend.submitFeedback(entry);
      $('fb-message').value = '';
      updateFbExportBtn();
      closeFeedbackModal();
      showToast(
        res.local
          ? (en ? 'Saved locally (connect Firebase to collect online).' : 'Спасибо! Отзыв сохранён локально (в демо-режиме).')
          : (en ? 'Thank you for your feedback!' : 'Спасибо за отзыв! Он успешно отправлен.'),
        'success',
        2800,
        'check'
      );
    } catch {
      $('fb-error').textContent = en ? 'Could not send feedback. Please try again.' : 'Не удалось отправить отзыв. Попробуйте ещё раз.';
      $('fb-error').classList.add('show');
    }
  };

  $('btn-fb-export').onclick = () => {
    const raw = localStorage.getItem('winter_snap_feedback') || '[]';
    const blob = new Blob([raw], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'winter-snap-feedback.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 500);
  };

  window.addEventListener('keydown', (e) => {
    if ($('overlay-feedback').classList.contains('active')) {
      if (e.key === 'Escape') closeFeedbackModal();
      return;
    }
    if (!$('screen-game').classList.contains('active')) return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.code === 'Space') {
      e.preventDefault();
      doSnap();
    } else if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'ArrowUp') {
      e.preventDefault();
      doFlip();
    }
  });

  const saved = loadSession();
  if (saved && saved.roomCode && (!urlCode || urlCode.toUpperCase() === saved.roomCode)) {
    try {
      const res = await appState.backend.joinRoom(saved.roomCode, saved.playerName || loadSavedName());
      await enterRoom(res.code, res.slot);
    } catch {
      clearSession();
    }
  }
}

boot();
