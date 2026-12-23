// Чистая логика игры Winter Snap! (Этап 1: Классический Snap!)
// Новые длины колод: 24 (6×4), 36 (9×4), 48 (12×4) — ровный сплит пополам.
// В комбинированном режиме ('combined'):
// - SNAP! на карточках-картинках ('image') забирает стопку БЕЗ проверки слова
// - SNAP! на карточках со словами/фразами ('word') запускает проверку перевода

export const DEFAULT_SETTINGS = {
  mode: 'classic',      // 'classic' (Этап 2: 'duel')
  format: 'study',      // 'fun' | 'study'
  level: 'A1',          // 'A1' | 'A2' | 'B1'
  quizType: 'oral',     // 'oral' | 'choice'
  cardView: 'combined', // 'combined' (картинки + слова) | 'word-only' | 'word-image'
  deckSize: 24,         // 24 | 36 | 48
  packIds: ['harry-potter', 'home-alone'],
  pauseOnMatch: false,  // true -> блокировать открытие следующей карты при совпадении, пока не нажмут SNAP!
};

export const VALID_DECK_SIZES = [24, 36, 48];
export const PENALTY_MS = 1500;
export const CHOICE_TIMER_MS = 10000;

export function shuffle(list, rng = Math.random) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function cloneState(state) {
  return {
    settings: {
      ...DEFAULT_SETTINGS,
      ...(state.settings || {}),
      packIds: (state.settings?.packIds || DEFAULT_SETTINGS.packIds).slice(),
    },
    turnSlot: state.turnSlot,
    decks: {
      p1: Array.isArray(state.decks?.p1) ? state.decks.p1.slice() : [],
      p2: Array.isArray(state.decks?.p2) ? state.decks.p2.slice() : [],
    },
    piles: {
      p1: Array.isArray(state.piles?.p1) ? state.piles.p1.slice() : [],
      p2: Array.isArray(state.piles?.p2) ? state.piles.p2.slice() : [],
    },
    stats: {
      p1: { snaps: 0, falseSnaps: 0, stars: 0, ...(state.stats?.p1 || {}) },
      p2: { snaps: 0, falseSnaps: 0, stars: 0, ...(state.stats?.p2 || {}) },
    },
    quiz: state.quiz
      ? { ...state.quiz, options: (state.quiz.options || []).slice() }
      : null,
    penalty: {
      p1: Number(state.penalty?.p1 || 0),
      p2: Number(state.penalty?.p2 || 0),
    },
    lastEvent: state.lastEvent ? { ...state.lastEvent } : null,
    winner: state.winner || null,
    usedFallback: Boolean(state.usedFallback),
  };
}

function otherSlot(slot) {
  return slot === 'p1' ? 'p2' : 'p1';
}

export function getCardPool(settings, allCards) {
  const allowedPacks = new Set(
    Array.isArray(settings.packIds) && settings.packIds.length > 0
      ? settings.packIds
      : ['harry-potter', 'home-alone']
  );
  const packCards = allCards.filter((c) => allowedPacks.has(c.packId));
  if (settings.format === 'study') {
    const levelCards = packCards.filter((c) => c.level === settings.level);
    return { primary: levelCards, fallback: packCards };
  }
  // В режиме 'fun' предпочитаем карточки-картинки
  const imageCards = packCards.filter((c) => c.cardType === 'image');
  return { primary: imageCards.length > 0 ? imageCards : packCards, fallback: packCards };
}

function pickUnique(preferred, fallback, count, alreadyUsed, rng) {
  const picked = [];
  for (const c of shuffle(preferred, rng)) {
    if (picked.length >= count) break;
    if (alreadyUsed.has(c.matchKey)) continue;
    alreadyUsed.add(c.matchKey);
    picked.push(c);
  }
  if (picked.length < count) {
    for (const c of shuffle(fallback, rng)) {
      if (picked.length >= count) break;
      if (alreadyUsed.has(c.matchKey)) continue;
      alreadyUsed.add(c.matchKey);
      picked.push(c);
    }
    return { picked, fellBack: true };
  }
  return { picked, fellBack: false };
}

export function buildDeck(settings, allCards, rng = Math.random) {
  const deckSize = VALID_DECK_SIZES.includes(settings.deckSize) ? settings.deckSize : 24;
  const neededConcepts = deckSize / 4; // 6, 9 или 12 уникальных понятий × 4 копии

  const { primary, fallback } = getCardPool(settings, allCards);
  const used = new Set();
  let chosen = [];
  let usedFallback = false;

  if (settings.format === 'study' && settings.cardView === 'combined') {
    // Комбинированный режим: ровно половина картинок + половина слов/фраз
    const imgTarget = Math.floor(neededConcepts / 2);
    const wordTarget = neededConcepts - imgTarget;

    const pImgs = primary.filter((c) => c.cardType === 'image');
    const fImgs = fallback.filter((c) => c.cardType === 'image');
    const pWords = primary.filter((c) => c.cardType === 'word');
    const fWords = fallback.filter((c) => c.cardType === 'word');

    const imgRes = pickUnique(pImgs, fImgs, imgTarget, used, rng);
    const wordRes = pickUnique(pWords, fWords, wordTarget, used, rng);
    chosen = imgRes.picked.concat(wordRes.picked);
    usedFallback = imgRes.fellBack || wordRes.fellBack;

    if (chosen.length < neededConcepts) {
      const rest = pickUnique(primary, fallback, neededConcepts - chosen.length, used, rng);
      chosen = chosen.concat(rest.picked);
      usedFallback = true;
    }
  } else if (settings.format === 'study') {
    // Режимы word-only / word-image: сначала слова, при нехватке — любые карточки уровня
    const pWords = primary.filter((c) => c.cardType === 'word');
    const res = pickUnique(pWords, primary, neededConcepts, used, rng);
    chosen = res.picked;
    usedFallback = false;
    if (chosen.length < neededConcepts) {
      const extra = pickUnique(fallback, allCards, neededConcepts - chosen.length, used, rng);
      chosen = chosen.concat(extra.picked);
      usedFallback = true;
    }
  } else {
    const res = pickUnique(primary, fallback, neededConcepts, used, rng);
    chosen = res.picked;
    usedFallback = res.fellBack;
  }

  const deck = [];
  let uidCounter = 1;
  chosen.forEach((card) => {
    for (let k = 0; k < 4; k += 1) {
      deck.push({ ...card, uid: `${card.id}#${uidCounter}` });
      uidCounter += 1;
    }
  });

  return { cards: shuffle(deck, rng), usedFallback };
}

export function createInitialState(settings, allCards, rng = Math.random) {
  const normalizedSettings = {
    ...DEFAULT_SETTINGS,
    ...settings,
    deckSize: VALID_DECK_SIZES.includes(settings?.deckSize)
      ? settings.deckSize
      : DEFAULT_SETTINGS.deckSize,
    packIds:
      Array.isArray(settings?.packIds) && settings.packIds.length > 0
        ? settings.packIds.slice()
        : DEFAULT_SETTINGS.packIds.slice(),
    pauseOnMatch: Boolean(settings?.pauseOnMatch),
  };
  const { cards, usedFallback } = buildDeck(normalizedSettings, allCards, rng);
  const half = cards.length / 2;

  return {
    settings: normalizedSettings,
    turnSlot: 'p1',
    decks: {
      p1: cards.slice(0, half),
      p2: cards.slice(half),
    },
    piles: {
      p1: [],
      p2: [],
    },
    stats: {
      p1: { snaps: 0, falseSnaps: 0, stars: 0 },
      p2: { snaps: 0, falseSnaps: 0, stars: 0 },
    },
    quiz: null,
    penalty: { p1: 0, p2: 0 },
    lastEvent: { type: 'start', ts: Date.now() },
    winner: null,
    usedFallback,
  };
}

export function getTopCards(state) {
  const p1Pile = state.piles?.p1 || [];
  const p2Pile = state.piles?.p2 || [];
  return {
    p1: p1Pile.length > 0 ? p1Pile[p1Pile.length - 1] : null,
    p2: p2Pile.length > 0 ? p2Pile[p2Pile.length - 1] : null,
  };
}

export function isMatch(state) {
  const { p1, p2 } = getTopCards(state);
  if (!p1 || !p2) return false;
  return p1.matchKey === p2.matchKey;
}

export function shouldTriggerQuiz(state, matchedCard) {
  if (!matchedCard) return false;
  if (state.settings.format !== 'study') return false;
  // В комбинированном режиме проверяем перевод ТОЛЬКО если пара случилась на карточке со словом!
  if (state.settings.cardView === 'combined') {
    return matchedCard.cardType === 'word';
  }
  return true;
}

export function checkWinner(state) {
  const p1Total = (state.decks?.p1 || []).length + (state.piles?.p1 || []).length;
  const p2Total = (state.decks?.p2 || []).length + (state.piles?.p2 || []).length;
  if (p1Total === 0 && p2Total > 0) return 'p2';
  if (p2Total === 0 && p1Total > 0) return 'p1';
  return null;
}

export function flipTopCard(state, slot, nowMs = Date.now(), rng = Math.random) {
  if (state.winner) return { ok: false, state, recycled: false, reason: 'finished' };
  if (state.quiz) return { ok: false, state, recycled: false, reason: 'quiz-active' };
  if (state.turnSlot !== slot) return { ok: false, state, recycled: false, reason: 'not-your-turn' };
  if (state.settings?.pauseOnMatch && isMatch(state)) {
    return { ok: false, state, recycled: false, reason: 'match-pending' };
  }

  const next = cloneState(state);
  let recycled = false;

  if (next.decks[slot].length === 0) {
    if (next.piles[slot].length === 0) {
      next.winner = checkWinner(next);
      return { ok: false, state: next, recycled: false, reason: 'no-cards' };
    }
    next.decks[slot] = shuffle(next.piles[slot], rng);
    next.piles[slot] = [];
    recycled = true;
  }

  const card = next.decks[slot].shift();
  next.piles[slot].push(card);

  const opp = otherSlot(slot);
  const oppTotal = next.decks[opp].length + next.piles[opp].length;
  next.turnSlot = oppTotal > 0 ? opp : slot;
  next.lastEvent = { type: recycled ? 'recycle-flip' : 'flip', by: slot, ts: nowMs, cardId: card.id };

  return { ok: true, state: next, recycled, reason: null };
}

export function buildQuizOptions(targetCard, pool, rng = Math.random) {
  const targetRu = targetCard.ru.trim();
  const seen = new Set([targetRu.toLowerCase()]);
  const distractors = [];

  for (const candidate of shuffle(pool, rng)) {
    const ru = (candidate.ru || '').trim();
    const key = ru.toLowerCase();
    if (!ru || seen.has(key)) continue;
    seen.add(key);
    distractors.push(ru);
    if (distractors.length === 3) break;
  }

  return shuffle([targetRu, ...distractors], rng);
}

export function applySnap(state, slot, nowMs = Date.now(), rng = Math.random, allCards = []) {
  if (state.winner) return { ok: false, type: 'ignored', state, reason: 'finished' };
  if (state.quiz) return { ok: false, type: 'ignored', state, reason: 'quiz-active' };
  if (nowMs < (state.penalty?.[slot] || 0)) {
    return { ok: false, type: 'ignored', state, reason: 'penalty-active' };
  }

  const next = cloneState(state);
  const opp = otherSlot(slot);

  if (!isMatch(next)) {
    next.stats[slot].falseSnaps += 1;
    next.penalty[slot] = nowMs + PENALTY_MS;
    let gavePenaltyCard = false;
    if (next.decks[slot].length > 0) {
      const penaltyCard = next.decks[slot].shift();
      if (penaltyCard) {
        next.decks[opp].push(penaltyCard);
        gavePenaltyCard = true;
      }
    }
    next.lastEvent = {
      type: 'false-snap',
      by: slot,
      gaveCard: gavePenaltyCard,
      ts: nowMs,
    };
    const winner = checkWinner(next);
    if (winner) next.winner = winner;
    return { ok: true, type: 'false', state: next, reason: null };
  }

  const topCard = getTopCards(next)[slot] || getTopCards(next)[opp];
  const wonCards = shuffle(next.piles.p1.concat(next.piles.p2), rng);
  next.piles.p1 = [];
  next.piles.p2 = [];
  next.decks[slot] = next.decks[slot].concat(wonCards);
  next.stats[slot].snaps += 1;
  next.turnSlot = opp;
  next.penalty.p1 = 0;
  next.penalty.p2 = 0;

  if (shouldTriggerQuiz(next, topCard)) {
    const poolSource = allCards.length > 0 ? allCards : next.decks.p1.concat(next.decks.p2);
    const { primary, fallback } = getCardPool(next.settings, poolSource);
    const optionPool = primary.length >= 4 ? primary : fallback;
    const isChoice = next.settings.quizType === 'choice';

    next.quiz = {
      card: topCard,
      claimedBy: slot,
      type: isChoice ? 'choice' : 'oral',
      showRu: false,
      options: isChoice ? buildQuizOptions(topCard, optionPool, rng) : [],
      startedAt: nowMs,
      resolved: false,
      isCorrect: null,
      timedOut: false,
    };
    next.lastEvent = { type: 'snap-win-quiz', by: slot, count: wonCards.length, cardId: topCard.id, ts: nowMs };
  } else {
    next.lastEvent = { type: 'snap-win', by: slot, count: wonCards.length, ts: nowMs };
    const winner = checkWinner(next);
    if (winner) next.winner = winner;
  }

  return { ok: true, type: 'valid', state: next, reason: null };
}

export function toggleQuizLanguage(state, isHost) {
  if (!state.quiz || !isHost) return { ok: false, state };
  const next = cloneState(state);
  next.quiz.showRu = !next.quiz.showRu;
  return { ok: true, state: next };
}

export function resolveOralQuiz(state, isCorrect, isHost) {
  if (!state.quiz || state.quiz.type !== 'oral' || !isHost) return { ok: false, state };
  const next = cloneState(state);
  const claimedBy = next.quiz.claimedBy;

  if (isCorrect) {
    next.stats[claimedBy].stars += 1;
    next.lastEvent = { type: 'quiz-correct', by: claimedBy, ts: Date.now() };
    next.quiz = null;
    const winner = checkWinner(next);
    if (winner) next.winner = winner;
  } else {
    next.quiz.resolved = true;
    next.quiz.isCorrect = false;
    next.quiz.showRu = true;
    next.lastEvent = { type: 'quiz-wrong', by: claimedBy, ts: Date.now() };
  }
  return { ok: true, state: next };
}

export function resolveChoiceQuiz(state, chosenRu, timedOut, actorSlot) {
  if (!state.quiz || state.quiz.type !== 'choice' || state.quiz.resolved) {
    return { ok: false, isCorrect: false, state };
  }
  if (actorSlot !== state.quiz.claimedBy) {
    return { ok: false, isCorrect: false, state };
  }

  const next = cloneState(state);
  const correctRu = next.quiz.card.ru.trim().toLowerCase();
  const isCorrect = !timedOut && typeof chosenRu === 'string' && chosenRu.trim().toLowerCase() === correctRu;

  if (isCorrect) {
    next.stats[actorSlot].stars += 1;
    next.lastEvent = { type: 'quiz-correct', by: actorSlot, ts: Date.now() };
  } else {
    next.lastEvent = { type: timedOut ? 'quiz-timeout' : 'quiz-wrong', by: actorSlot, ts: Date.now() };
  }

  next.quiz.resolved = true;
  next.quiz.isCorrect = isCorrect;
  next.quiz.timedOut = Boolean(timedOut);
  next.quiz.chosenRu = chosenRu || null;
  next.quiz.showRu = true;

  return { ok: true, isCorrect, state: next };
}

export function closeQuiz(state) {
  if (!state.quiz) return state;
  const next = cloneState(state);
  next.quiz = null;
  const winner = checkWinner(next);
  if (winner) next.winner = winner;
  return next;
}

export function finishByHost(state) {
  const next = cloneState(state);
  next.quiz = null;
  const p1Cards = next.decks.p1.length + next.piles.p1.length;
  const p2Cards = next.decks.p2.length + next.piles.p2.length;

  if (p1Cards > p2Cards) {
    next.winner = 'p1';
  } else if (p2Cards > p1Cards) {
    next.winner = 'p2';
  } else if (next.stats.p1.stars > next.stats.p2.stars) {
    next.winner = 'p1';
  } else if (next.stats.p2.stars > next.stats.p1.stars) {
    next.winner = 'p2';
  } else {
    next.winner = 'draw';
  }

  next.lastEvent = { type: 'host-finish', ts: Date.now() };
  return next;
}
