// Winter Snap! automated tests (zero-dependency browser ES module runner)

const results = [];
const resultsEl = document.getElementById('results');
const summaryEl = document.getElementById('summary');

function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'Assertion failed');
}

function assertEqual(actual, expected, msg) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) {
    throw new Error(`${msg ? msg + ': ' : ''}expected ${e}, got ${a}`);
  }
}

function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (err) {
    results.push({ name, ok: false, error: err && err.message ? err.message : String(err) });
  }
}

function seededRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function renderResults() {
  const passed = results.filter((r) => r.ok).length;
  const failed = results.length - passed;
  resultsEl.innerHTML = '';
  for (const r of results) {
    const li = document.createElement('li');
    li.className = r.ok ? 'pass' : 'fail';
    li.textContent = `${r.ok ? 'PASS' : 'FAIL'} — ${r.name}`;
    if (!r.ok && r.error) {
      const span = document.createElement('span');
      span.className = 'err';
      span.textContent = r.error;
      li.appendChild(span);
    }
    resultsEl.appendChild(li);
  }
  summaryEl.className = failed === 0 ? 'pass' : 'fail';
  summaryEl.textContent = `Итого: ${passed}/${results.length} пройдено, ошибок: ${failed}`;
  document.body.dataset.status = failed === 0 ? 'PASS' : 'FAIL';
  document.body.dataset.passed = String(passed);
  document.body.dataset.failed = String(failed);
}

async function run() {
  const packsMod = await import('../data/packs.js');
  const cardsMod = await import('../data/cards.js');
  const game = await import('../js/game.js');
  const { PACKS, getUnlockedPacks } = packsMod;
  const { CARDS } = cardsMod;

  test('PACKS содержит harry-potter и home-alone с SVG iconName', () => {
    const ids = PACKS.map((p) => p.id);
    assert(ids.includes('harry-potter'), 'Нет harry-potter');
    assert(ids.includes('home-alone'), 'Нет home-alone');
    const unlocked = getUnlockedPacks();
    assert(unlocked.length >= 2, 'Должно быть минимум 2 открытых набора');
    for (const p of unlocked) {
      assert(typeof p.iconName === 'string' && p.iconName.length > 0, `Нет iconName у ${p.id}`);
    }
  });

  test('ha-clever-boy переводится строго как "Умный мальчик"', () => {
    const clever = CARDS.find((c) => c.id === 'ha-clever-boy');
    assert(Boolean(clever), 'Карточка ha-clever-boy не найдена');
    assertEqual(clever.en, 'Clever Boy');
    assertEqual(clever.ru, 'Умный мальчик');
  });

  test('CARDS содержит 72 карточки (по 6 image + 6 word на каждый pack/level)', () => {
    assertEqual(CARDS.length, 72, 'total cards');
    const allIds = new Set();
    for (const c of CARDS) {
      assert(!allIds.has(c.id), `Дубликат id: ${c.id}`);
      allIds.add(c.id);
      assert(c.cardType === 'image' || c.cardType === 'word', `Неверный cardType у ${c.id}`);
      assert(typeof c.iconName === 'string' && c.iconName.length > 0, `Нет iconName у ${c.id}`);
      assertEqual(c.duel, null, `duel должен быть null у ${c.id}`);
    }
    for (const packId of ['harry-potter', 'home-alone']) {
      for (const level of ['A1', 'A2', 'B1']) {
        const subset = CARDS.filter((c) => c.packId === packId && c.level === level);
        assertEqual(subset.filter((c) => c.cardType === 'image').length, 6, `${packId}/${level} images`);
        assertEqual(subset.filter((c) => c.cardType === 'word').length, 6, `${packId}/${level} words`);
        const ruSet = new Set(subset.map((c) => c.ru.trim().toLowerCase()));
        assertEqual(ruSet.size, subset.length, `Дубли ru в ${packId}/${level}`);
      }
    }
  });

  test('buildDeck строит точные длины 24, 36 и 48 (ровно по 4 копии каждого понятия)', () => {
    for (const size of [24, 36, 48]) {
      const built = game.buildDeck({ ...game.DEFAULT_SETTINGS, deckSize: size }, CARDS, seededRng(size));
      assertEqual(built.cards.length, size, `deckSize=${size}`);
      assertEqual(built.usedFallback, false, `без fallback на 2 наборах для ${size}`);
      const counts = {};
      for (const c of built.cards) counts[c.matchKey] = (counts[c.matchKey] || 0) + 1;
      const vals = Object.values(counts);
      assertEqual(vals.length, size / 4, `уникальных понятий для ${size}`);
      assert(vals.every((v) => v === 4), `все понятия по 4 копии для ${size}`);
    }
  });

  test('combined режим смешивает карточки image и word', () => {
    const built = game.buildDeck({ ...game.DEFAULT_SETTINGS, format: 'study', cardView: 'combined', deckSize: 24 }, CARDS, seededRng(11));
    const imgs = new Set(built.cards.filter((c) => c.cardType === 'image').map((c) => c.matchKey));
    const words = new Set(built.cards.filter((c) => c.cardType === 'word').map((c) => c.matchKey));
    assertEqual(imgs.size, 3, '3 image concepts in 24-card deck');
    assertEqual(words.size, 3, '3 word concepts in 24-card deck');
  });

  test('SNAP на image-карте в combined НЕ открывает квиз, а на word-карте ОТКРЫВАЕТ квиз', () => {
    const imgCard = CARDS.find((c) => c.cardType === 'image');
    const wordCard = CARDS.find((c) => c.cardType === 'word');

    const baseImg = {
      settings: { ...game.DEFAULT_SETTINGS, format: 'study', cardView: 'combined', quizType: 'oral' },
      turnSlot: 'p1',
      decks: { p1: [wordCard], p2: [imgCard] },
      piles: { p1: [imgCard], p2: [{ ...imgCard, uid: 'img-2' }] },
      stats: { p1: { snaps: 0, falseSnaps: 0, stars: 0 }, p2: { snaps: 0, falseSnaps: 0, stars: 0 } },
      quiz: null,
      penalty: { p1: 0, p2: 0 },
      lastEvent: null,
      winner: null,
    };
    const rImg = game.applySnap(baseImg, 'p1', 1000, seededRng(1), CARDS);
    assertEqual(rImg.type, 'valid');
    assertEqual(rImg.state.quiz, null, 'NO quiz on image pair!');

    const baseWord = {
      ...baseImg,
      piles: { p1: [wordCard], p2: [{ ...wordCard, uid: 'word-2' }] },
    };
    const rWord = game.applySnap(baseWord, 'p1', 1000, seededRng(1), CARDS);
    assertEqual(rWord.type, 'valid');
    assert(rWord.state.quiz !== null, 'Quiz MUST open on word pair!');
  });

  test('createInitialState делит колоды 24/36/48 ровно пополам (12+12, 18+18, 24+24)', () => {
    for (const size of [24, 36, 48]) {
      const st = game.createInitialState({ ...game.DEFAULT_SETTINGS, deckSize: size }, CARDS, seededRng(7));
      assertEqual(st.decks.p1.length, size / 2);
      assertEqual(st.decks.p2.length, size / 2);
    }
  });

  test('Review Focus #1: пустая закрытая колода переворачивает открытую стопку', () => {
    const [c1, c2] = CARDS;
    const st = {
      settings: { ...game.DEFAULT_SETTINGS, format: 'fun' },
      turnSlot: 'p1',
      decks: { p1: [], p2: [c2] },
      piles: { p1: [c1, c2], p2: [] },
      stats: { p1: { snaps: 0, falseSnaps: 0, stars: 0 }, p2: { snaps: 0, falseSnaps: 0, stars: 0 } },
      quiz: null,
      penalty: { p1: 0, p2: 0 },
      lastEvent: null,
      winner: null,
    };
    const res = game.flipTopCard(st, 'p1', 1000, seededRng(5));
    assertEqual(res.ok, true);
    assertEqual(res.recycled, true);
    assertEqual(res.state.piles.p1.length, 1);
  });

  test('Review Focus #2 и #3: ложный SNAP при пустой стопке и при 0 закрытых карт', () => {
    const st = game.createInitialState(game.DEFAULT_SETTINGS, CARDS, seededRng(3));
    const r0 = game.applySnap(st, 'p1', 2000, seededRng(4));
    assertEqual(r0.type, 'false');
    assertEqual(r0.state.penalty.p1, 3500);

    const [c1, c2] = [CARDS[0], CARDS[1]];
    const stEmpty = {
      settings: { ...game.DEFAULT_SETTINGS, format: 'fun' },
      turnSlot: 'p1',
      decks: { p1: [], p2: [c2] },
      piles: { p1: [c1], p2: [c2] },
      stats: { p1: { snaps: 0, falseSnaps: 0, stars: 0 }, p2: { snaps: 0, falseSnaps: 0, stars: 0 } },
      quiz: null,
      penalty: { p1: 0, p2: 0 },
      lastEvent: null,
      winner: null,
    };
    const rEmpty = game.applySnap(stEmpty, 'p1', 1000, seededRng(1));
    assertEqual(rEmpty.type, 'false');
    assertEqual(rEmpty.state.decks.p1.length, 0);
    assertEqual(rEmpty.state.decks.p2.length, 1);
  });

  test('Review Focus #4 и #5: 4 уникальных варианта + блокировка во время квиза/штрафа', () => {
    const pool = CARDS.filter((c) => c.packId === 'harry-potter' && c.level === 'A1');
    for (const t of pool) {
      const opts = game.buildQuizOptions(t, pool, seededRng(t.en.length * 11));
      assertEqual(opts.length, 4);
      assertEqual(new Set(opts).size, 4);
      assert(opts.includes(t.ru));
    }
    const c = CARDS[0];
    const stQuiz = {
      settings: { ...game.DEFAULT_SETTINGS, format: 'study' },
      turnSlot: 'p1',
      decks: { p1: [CARDS[1]], p2: [CARDS[2]] },
      piles: { p1: [c], p2: [{ ...c, uid: 'c2' }] },
      stats: { p1: { snaps: 0, falseSnaps: 0, stars: 0 }, p2: { snaps: 0, falseSnaps: 0, stars: 0 } },
      quiz: { card: c, claimedBy: 'p1', type: 'oral', showRu: false, options: [], resolved: false },
      penalty: { p1: 0, p2: 0 },
      lastEvent: null,
      winner: null,
    };
    assertEqual(game.flipTopCard(stQuiz, 'p1', 1000).ok, false);
    assertEqual(game.applySnap(stQuiz, 'p2', 1000).ok, false);
  });

  test('Устная и тестовая проверки + checkWinner/finishByHost', () => {
    const c = CARDS.find((x) => x.cardType === 'word');
    const stOral = {
      settings: { ...game.DEFAULT_SETTINGS, format: 'study', quizType: 'oral' },
      turnSlot: 'p1',
      decks: { p1: [CARDS[1], CARDS[2]], p2: [CARDS[3]] },
      piles: { p1: [], p2: [] },
      stats: { p1: { snaps: 1, falseSnaps: 0, stars: 0 }, p2: { snaps: 0, falseSnaps: 0, stars: 0 } },
      quiz: { card: c, claimedBy: 'p1', type: 'oral', showRu: false, options: [], resolved: false },
      penalty: { p1: 0, p2: 0 },
      lastEvent: null,
      winner: null,
    };
    assertEqual(game.toggleQuizLanguage(stOral, false).ok, false);
    const graded = game.resolveOralQuiz(game.toggleQuizLanguage(stOral, true).state, true, true);
    assertEqual(graded.state.stats.p1.stars, 1);

    const tie = {
      decks: { p1: [CARDS[0]], p2: [CARDS[1]] },
      piles: { p1: [], p2: [] },
      stats: { p1: { snaps: 1, falseSnaps: 0, stars: 0 }, p2: { snaps: 1, falseSnaps: 0, stars: 2 } },
      quiz: null,
      winner: null,
    };
    assertEqual(game.finishByHost(tie).winner, 'p2');
  });

  test('pauseOnMatch блокирует переворот поверх пары, а классика (false) позволяет пропустить пару', () => {
    const c1 = CARDS[0];
    const c2 = CARDS[1];
    const base = {
      settings: { ...game.DEFAULT_SETTINGS, pauseOnMatch: false },
      turnSlot: 'p1',
      decks: { p1: [c2], p2: [c2] },
      piles: { p1: [c1], p2: [{ ...c1, uid: 'dup' }] },
      stats: { p1: { snaps: 0, falseSnaps: 0, stars: 0 }, p2: { snaps: 0, falseSnaps: 0, stars: 0 } },
      quiz: null,
      penalty: { p1: 0, p2: 0 },
      lastEvent: null,
      winner: null,
    };
    const classicFlip = game.flipTopCard(base, 'p1', 1000, seededRng(1));
    assertEqual(classicFlip.ok, true, 'classic allows flipping over a match');

    const pausedState = { ...base, settings: { ...base.settings, pauseOnMatch: true } };
    const pausedFlip = game.flipTopCard(pausedState, 'p1', 1000, seededRng(1));
    assertEqual(pausedFlip.ok, false, 'pauseOnMatch must block flip');
    assertEqual(pausedFlip.reason, 'match-pending');
  });

  renderResults();
}

run();
