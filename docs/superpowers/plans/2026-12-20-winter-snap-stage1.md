# План сборки: Winter Snap! — Этап 1 (Классический Snap!)

> **Для исполнителя:** REQUIRED SUB-SKILL: использовать `superpowers:subagent-driven-development` (по одному свежему проверяющему на задачу) или `superpowers:executing-plans` (нативное выполнение) для пошаговой реализации. Шаги отмечаются чекбоксами (`- [ ]`).

**Цель:** Собрать браузерную новогоднюю онлайн-игру **Winter Snap!** для двоих (вход по имени, ссылка/код комнаты, зелёный бархатный CSS 3D-стол со снегом и ёлочками, Классический Snap! с учебным и неучебным форматами, проверкой перевода `EN ↔ RU` / тестом из 4 вариантов, ложным SNAP и длиной партии 14/26/38 карт) на чистом HTML/CSS/JS + Firebase Realtime Database.

**Архитектура:** Статический фронтенд без сборки (нативные ES-модули `<script type="module">`). Вся логика правил изолирована в чистом модуле `js/game.js`, данные наборов и карточек — в `data/packs.js` и `data/cards.js`, сетевой слой Firebase (плюс встроенный локальный демо-режим для проверки без ключей) — в `js/firebase.js`, а UI/3D-стол — в `index.html`, `styles/*.css` и `js/app.js`.

**Стек:** HTML5, CSS3 (3D perspective / animations), Vanilla JavaScript (ES Modules), Firebase Realtime Database (modular SDK через CDN), Web Audio API (звуки без mp3), локальные сгенерированные иллюстрации `assets/cards/*.png` (или сжатые WebP), браузерный раннер тестов (`tests/test-runner.html`).

**Спецификация:** [2026-12-20-winter-snap-stage1-design.md](../../specs/2026-12-20-winter-snap-stage1-design.md)

---

## Глобальные ограничения (из спецификации)

- Чистый статический `HTML / CSS / JS` без обязательной сборки и без WebGL/Three.js.
- Основной язык интерфейса — русский. Переключатель `EN / RU` используется **только для показа/проверки перевода слов** в учебном режиме.
- Длины колод строго `14` (`3×4 + 1×2`), `26` (`6×4 + 1×2`), `38` (`9×4 + 1×2`), делятся ровно пополам (`7+7`, `13+13`, `19+19`).
- Стартовые наборы: `harry-potter` («Гарри Поттер») и `home-alone` («Один дома»), оба `access: 'free'`, `isLocked: false`; минимум **10 уникальных карточек на каждый уровень (`A1`, `A2`, `B1`) в каждом наборе** (`60` карточек всего).
- Оба способа проверки перевода в учебном режиме: **`Устно (Учитель)`** (кнопки и переключатель `EN / RU` только у Хоста) и **`4 варианта (Таймер)`** (10 сек, работает без учителя).
- Переключатель вида учебных карт: **`Только EN-слово`** / **`Слово + иллюстрация`**.
- Ложный SNAP: блокировка кнопки на `1500` мс + передача `1` карты из закрытой колоды нарушителя в низ колоды соперника (если закрытая колода не пуста).
- В бесплатных наборах разрешены стилизованные герои-архетипы и предметы в единой книжно-новогодней рисовке (без перерисовки реальных фотографий актёров и кадров); задел под будущие платные наборы (`access: 'paid'`, `isLocked: true`) на оригинальных/классических зимних темах.
- Папка проекта: `C:\Users\Yaroslav\.gemini\antigravity\scratch\winter-snap`.

## Фокус проверки (Review Focus — 5 критичных граничных случаев)

1. **Пустая закрытая колода при непустой открытой стопке:** на своём ходе игрок не проигрывает внезапно — открытая стопка перемешивается, переворачивается в закрытую колоду, и сразу открывается верхняя карта (тест в Task 2).
2. **Ложный `SNAP!` при пустой открытой стопке (или когда открыта только одна стопка):** фиксируется как ложный SNAP без ошибки обращения к `null` (тест в Task 2).
3. **Ложный `SNAP!` при 0 карт в закрытой колоде:** применяется пауза `1500` мс, карты не уходят в минус и в колоду соперника не попадает `undefined` (тест в Task 2).
4. **Варианты ответа в тесте (`4 варианта`):** всегда ровно 4 уникальные русские строки, включая правильный перевод целевой карточки, без дублей (тест в Task 2).
5. **Попытка открыть карту или нажать `SNAP!` во время активного квиза либо во время паузы `penaltyUntil`:** действие игнорируется и не меняет состояние игры (тест в Task 2).

---

## Структура файлов

```text
winter-snap/
├── index.html                  # Разметка: вход, лобби, CSS 3D-стол, квиз, финал
├── styles/
│   ├── theme.css               # Палитра, бархат, золото, снег, ёлочки, гирлянда
│   └── table.css               # CSS 3D-перспектива стола, стопки, анимации карт, адаптив
├── data/
│   ├── packs.js                # Реестр наборов (free/paid метаданные)
│   └── cards.js                # 60 карточек: HP + Home Alone × (A1, A2, B1) × 10
├── js/
│   ├── config.js               # FIREBASE_CONFIG (шаблон) + настройки по умолчанию
│   ├── audio.js                # Лёгкий синтез звуков через Web Audio API
│   ├── game.js                 # Чистые функции правил Классического Snap!
│   ├── firebase.js             # Firebase RTDB + локальный DemoAdapter (BroadcastChannel + бот)
│   └── app.js                  # UI-контроллер, горячие клавиши, предзагрузка картинок
├── assets/cards/               # Единые сгенерированные иллюстрации карточек
├── tests/
│   ├── test-runner.html        # Автономный браузерный раннер тестов (ES-модули, без Node)
│   └── game.test.js            # Тесты данных и всех правил + 5 кейсов Review Focus
├── firebase.rules.json         # Правила безопасности Firebase RTDB
└── README.md                   # Инструкция: Firebase за 5 мин, хостинг, редактирование карт
```

---

### Task 1: Наборы, стартовый словарь (60 карточек) и каркас тестов

**Файлы:**
- Create: `data/packs.js`
- Create: `data/cards.js`
- Create: `tests/test-runner.html`
- Create: `tests/game.test.js`

**Интерфейсы:**
- Produces `data/packs.js`: `export const PACKS = [{ id, title, description, themeColor, badge, access, isLocked }]` и `export function getUnlockedPacks()`
- Produces `data/cards.js`: `export const CARDS = [{ id, packId, level, matchKey, en, ru, kind, image, artPrompt, glyph, duel }]` (`kind`: `'hero' | 'item' | 'scene'`, `level`: `'A1' | 'A2' | 'B1'`, `duel: null`)

- [ ] **Step 1: Создать `tests/test-runner.html` и failing-тесты целостности данных в `tests/game.test.js`**
  - Простой мини-раннер `test(name, fn)` / `assertEqual` / `assert`, выводящий итог (`PASS/FAIL`) прямо на страницу и в `console` / `document.body.dataset.status`.
  - Проверки:
    - В `PACKS` есть `harry-potter` и `home-alone` (оба `access: 'free'`, `isLocked: false`).
    - Для каждой комбинации `(packId, level)` (`2 × 3 = 6`) в `CARDS` **ровно ≥10** карточек с уникальными `id` и уникальными `matchKey`.
    - У каждой карточки заполнены непустые `en`, `ru`, `image` (путь вида `assets/cards/<id>.png`), `glyph`, `artPrompt`, и `duel === null`.
    - Внутри одного набора и уровня нет дублирующихся `ru` переводов (чтобы в «4 варианта» не было двух одинаковых кнопок).
- [ ] **Step 2: Проверить падение тестов**
  - Открыть `tests/test-runner.html` (через локальный Python-сервер + `browser` subagent или проверку импорта) — убедиться, что тест падает из-за отсутствия модулей `data/packs.js` и `data/cards.js`.
- [ ] **Step 3: Создать `data/packs.js` и `data/cards.js`**
  - Наполнить 60 продуманных, подходящих по возрасту и уровню (`A1`, `A2`, `B1`) карточек (по 10 для `harry-potter` и 10 для `home-alone` на каждом уровне), включая стилизованных героев-архетипов (юный волшебник в очках, подруга с книгой, рыжий друг, хитрый мальчик в шапке, двое неуклюжих грабителей, дама с голубями) и культовые зимние предметы/сценки (сова, шарф, распределяющая шляпа, билет на поезд, сырная пицца, банки с краской, камин, ёлка, утюг, письмо, метла и др.).
  - У каждого `artPrompt` единый стиль-заголовок для последующей генерации картинок.
- [ ] **Step 4: Проверить прохождение тестов**
  - Ожидание: все проверки целостности наборов и 60 карточек зелёные (`PASS`).

---

### Task 2: Чистый движок правил (`js/game.js`) — TDD

**Файлы:**
- Create: `js/game.js`
- Modify: `tests/game.test.js`

**Интерфейсы:**
- Consumes: `CARDS` from `data/cards.js`
- Produces:
  - `export const DEFAULT_SETTINGS = { mode: 'classic', format: 'study', level: 'A1', quizType: 'oral', cardView: 'word-only', deckSize: 26, packIds: ['harry-potter', 'home-alone'] }`
  - `export const PENALTY_MS = 1500`
  - `export const CHOICE_TIMER_MS = 10000`
  - `export function shuffle(list, rng = Math.random)`
  - `export function getCardPool(settings, cards)`
  - `export function buildDeck(settings, cards, rng = Math.random)` → `{ cards: Card[], usedFallback: boolean }` (точные длины `14`, `26`, `38` с формулами `3×4+1×2`, `6×4+1×2`, `9×4+1×2`)
  - `export function createInitialState(settings, cards, rng = Math.random)`
  - `export function getTopCards(state)` → `{ p1: Card | null, p2: Card | null }`
  - `export function isMatch(state)` → `boolean`
  - `export function flipTopCard(state, slot, nowMs, rng = Math.random)` → `{ ok, state, recycled, reason }`
  - `export function applySnap(state, slot, nowMs, rng = Math.random)` → `{ ok, type: 'valid' | 'false' | 'ignored', state, reason }`
  - `export function buildQuizOptions(targetCard, pool, rng = Math.random)` → `string[]` (ровно 4 уникальных русских перевода)
  - `export function toggleQuizLanguage(state, isHost)` → `{ ok, state }`
  - `export function resolveOralQuiz(state, isCorrect, isHost)` → `{ ok, state }`
  - `export function resolveChoiceQuiz(state, chosenRu, timedOut, slot)` → `{ ok, isCorrect, state }`
  - `export function checkWinner(state)` → `'p1' | 'p2' | null`
  - `export function finishByHost(state)` → `state`

- [ ] **Step 1: Написать failing-тесты в `tests/game.test.js`**
  - `buildDeck` для `14 / 26 / 38` (проверка точных длин, сплита `7+7`, `13+13`, `19+19`, кратностей `4/2` и работы на **одном** наборе на `38` карт).
  - Очередность ходов `flipTopCard` (свой ход разрешён, чужой — отклонён).
  - **Review Focus #1:** закрытая колода пуста, открытая непуста → открытая перемешивается, возвращается в закрытую, верхняя карта открывается.
  - **Review Focus #2:** `applySnap` при пустой открытой стопке (или только 1 открытой карте) → `type: 'false'`, `penalty[slot] = nowMs + 1500`.
  - **Review Focus #3:** ложный SNAP при `decks[slot].length === 0` → штрафная пауза без отрицательного числа карт и без `undefined` у соперника.
  - Верный SNAP в режиме `fun` (`Без учёбы`) забирает обе открытые стопки в низ закрытой колоды победителя, `quiz === null`, увеличивает `stats[slot].snaps`.
  - Верный SNAP в режиме `study` (`Учебный`) открывает `state.quiz` (`showRu: false`, `options` из 4 строк для `quizType === 'choice'`).
  - **Review Focus #4:** `buildQuizOptions` возвращает ровно 4 уникальных варианта, содержит `targetCard.ru`.
  - **Review Focus #5:** `flipTopCard` и `applySnap` отклоняются, когда `state.quiz !== null` или `nowMs < state.penalty[slot]`.
  - `resolveOralQuiz` / `toggleQuizLanguage` доступны только Хосту (`isHost === true`).
  - `resolveChoiceQuiz`: верный ответ даёт `+1 ⭐`, неверный или таймаут оставляет `+0 ⭐`, открывает `showRu: true` и сохраняет стопку у победителя SNAP.
  - `checkWinner` возвращает победителя только когда `decks[loser].length + piles[loser].length === 0`.
  - `finishByHost` определяет победителя по сумме карт, при равенстве — по звёздам.
- [ ] **Step 2: Проверить падение тестов** в `tests/test-runner.html`.
- [ ] **Step 3: Реализовать `js/game.js`** с чистыми иммутабельными (копирующими) функциями, без привязки к DOM и Firebase.
- [ ] **Step 4: Запустить `tests/test-runner.html`** — убедиться, что все тесты `game.js` зелёные (`PASS`).

---

### Task 3: Проба единого художественного стиля (4 карточки) — стоп-точка для проверки

**Файлы:**
- Create: `assets/cards/hp-boy-wizard.png` (проба 1 — стилизованный герой «Гарри Поттер»)
- Create: `assets/cards/hp-owl.png` (проба 2 — предмет «Гарри Поттер»)
- Create: `assets/cards/ha-clever-boy.png` (проба 3 — стилизованный герой «Один дома»)
- Create: `assets/cards/ha-cheese-pizza.png` (проба 4 — предмет «Один дома»)

- [ ] **Step 1: Зафиксировать единый стиль-промт** (тёплая книжная новогодняя иллюстрация гуашью и золотой поталью, мягкий зимний свет, богатые бордово-изумрудные и кремовые оттенки, чистая композиция по центру на вертикальной карточке `3:4`, **без текста и букв на картинке**, без перерисовки реальных фотографий актёров).
- [ ] **Step 2: Сгенерировать 4 пробные карточки** с помощью `image-generator` в параллели и проверить их визуально через `read_file`.
- [ ] **Step 3: Сохранить и показать пользователю** (при желании доделать стиль до запуска больших пакетов) — после подтверждения переходить к Task 4.

---

### Task 4: Пакетная генерация иллюстраций `assets/cards/`

**Файлы:**
- Create: `assets/cards/*.png` (все 60 карточек пакетами: сначала 20 карточек `A1`, затем 20 `A2`, затем 20 `B1`)

- [ ] **Step 1: Сгенерировать пакет `A1`** (10 HP + 10 Home Alone) в едином утверждённом стиле из Task 3.
- [ ] **Step 2: Сгенерировать пакеты `A2` и `B1`** в том же стиле.
- [ ] **Step 3: Проверить вес файлов** (при наличии Python/Pillow при желании сжать до аккуратного размера под мобильные сети, например 512px по ширине / WebP или оптимизированный PNG).
- [ ] **Step 4: Сверить совпадение всех `image` путей из `data/cards.js` с файлами в `assets/cards/`** (автотестом). *(UI всегда сохраняет мягкий фолбэк-бейдж на случай медленного интернета.)*

---

### Task 5: Сетевой слой (`js/config.js`, `js/firebase.js`, `firebase.rules.json`)

**Файлы:**
- Create: `js/config.js`
- Create: `js/firebase.js`
- Create: `firebase.rules.json`

**Интерфейсы:**
- Produces `js/config.js`: `export const FIREBASE_CONFIG = { ... }`, `export function isFirebaseConfigured()`
- Produces `js/firebase.js`:
  - `export function generateRoomCode()` → 4 символа без путаницы `0/O/1/I` (например, `HP42`)
  - `export function getOrCreatePlayerId()` / `saveSession({ roomCode, playerName, slot })` / `loadSession()` / `clearSession()`
  - `export async function createBackend()` → объект с методами:
    - `mode`: `'firebase' | 'demo'`
    - `createRoom(playerName)` → `{ code, slot: 'p1' }`
    - `joinRoom(code, playerName)` → `{ code, slot: 'p1' | 'p2' }`
    - `subscribeRoom(code, onChange)` → `unsubscribe()`
    - `updateSettings(code, settings)`
    - `setReady(code, slot, ready)`
    - `startGame(code, initialState)`
    - `updateState(code, nextState)`
    - `claimSnap(code, slot, type, nowMs)` → `{ won: boolean, claim }` (в Firebase через `runTransaction` + `serverTimestamp()`)
    - `clearSnapClaim(code)`
    - `finishToLobby(code)`
    - `disconnect()`
  - **Встроенный `DemoBackend`** (активируется автоматически, если ключи Firebase ещё не вставлены): синхронизирует две вкладки одного браузера через `BroadcastChannel` + `localStorage` **и** поддерживает быстрый запуск «Потренироваться с ботом» на одном экране — чтобы всю игру можно было проверить до регистрации в Firebase!

- [ ] **Step 1: Создать `js/config.js`** с аккуратным пустым шаблоном `FIREBASE_CONFIG` и понятными русскими комментариями.
- [ ] **Step 2: Написать `firebase.rules.json`** (запрет `.read`/`.write` на корне `/rooms`, доступ только к известному коду `/rooms/$code`, базовая валидация `deckSize` и длины имени).
- [ ] **Step 3: Реализовать `js/firebase.js`** с Firebase v10 modular CDN imports (подгружается только когда `isFirebaseConfigured() === true`, чтобы в демо-режиме игра работала мгновенно и даже без интернета!) и `DemoBackend` (BroadcastChannel + localStorage).
- [ ] **Step 4: Проверить синтаксис и локальное создание/подключение комнаты** в двух вкладках браузера (через `DemoBackend`).

---

### Task 6: Праздничный CSS 3D-стол, разметка и звуки

**Файлы:**
- Create: `index.html`
- Create: `styles/theme.css`
- Create: `styles/table.css`
- Create: `js/audio.js`

**Интерфейсы:**
- Produces `js/audio.js`: `export function playFlip()`, `export function playSnapWin()`, `export function playSnapFalse()`, `export function playQuizCorrect()`, `export function playQuizWrong()`, `export function setMuted(muted)`, `export function isMuted()`

- [ ] **Step 1: Создать `styles/theme.css`** — глубокий зимний фон, мягкие снежинки (чистый CSS), стилизованные **ёлочки** и тёплая гирлянда по углам, золотые и бордовые акценты, премиальная типографика, читаемые кнопки и карточки, индикатор демо-режима (маленький ненавязчивый бейдж, если Firebase ещё не подключён).
- [ ] **Step 2: Создать `styles/table.css`** — зелёный бархатный стол с радиальным световым пятном и золотым кантом, лёгкая CSS 3D-перспектива (`perspective(1100px) rotateX(18deg)` на десктопе, смягчённая на узких смартфонах), 3D-объём закрытых колод (стопка слоёв), плавный 3D-переворот карты при открытии, **две открытые стопки рядом по центру**, соперник сверху напротив, своя колода и крупная кнопка **`SNAP!`** снизу, анимация встряски + обратный отсчёт `1.5` сек при ложном SNAP, оверлей проверки перевода с крупной кнопкой **`EN / RU`** и чёткими вариантами ответа.
- [ ] **Step 3: Создать `index.html`** с 5 чистыми экранами (`#screen-entry`, `#screen-lobby`, `#screen-game`, `#overlay-quiz`, `#screen-finish`) и кнопкой отключения звука / «Завершить партию» для Хоста / «Сыграть с ботом» в демо-режиме.
- [ ] **Step 4: Реализовать `js/audio.js`** — мягкие процедурные звуки (шорох карты, звонкий праздничный аккорд при SNAP, короткий глухой щелчок при ложном SNAP) через Web Audio API с авторазблокировкой после первого клика.

---

### Task 7: Связка интерфейса и сетевого цикла (`js/app.js`)

**Файлы:**
- Create: `js/app.js`

**Интерфейсы:**
- Consumes: `PACKS`, `CARDS`, `js/config.js`, `js/game.js`, `js/firebase.js`, `js/audio.js`

- [ ] **Step 1: Реализовать переходы экранов и автоподстановку `?room=XXXX`** из URL при загрузке страницы + автопереподключение по `localStorage` сессии.
- [ ] **Step 2: Связать лобби** — мгновенная синхронизация всех настроек (`format`, `level`, `quizType`, `cardView`, `deckSize`, `packIds`), кнопки «Скопировать ссылку» и «Скопировать код», предзагрузка картинок выбранных наборов при нажатии «Начать игру», аккуратный заблокированный слот «Дуэль — Скоро» и опора на `isLocked` в `PACKS`.
- [ ] **Step 3: Связать игровой стол** — клики по колоде / клавиши `Enter`, `E`, `ArrowUp` для открытия карты; клик по `SNAP!` / клавиша `Space` для захвата; защита от повторных кликов во время отправки транзакции; отображение таймера штрафа `1.5` сек; учёт `cardView` (`Только EN-слово` скрывает картинку до квиза, `Слово + иллюстрация` показывает сразу).
- [ ] **Step 4: Связать оверлей проверки перевода** — `Устно (Учитель)` (переключатель `EN ↔ RU` и кнопки `✅ Засчитано` / `❌ Ошибка` активны **только у Хоста**, второй игрок видит обновление мгновенно) и `4 варианта (Таймер)` (10-секундный отсчёт, автопроверка при клике или истечении таймера).
- [ ] **Step 5: Связать финал, реванш и возврат в комнату**, плюс лёгкий бот-соперник для локального демо-теста без второй вкладки (чтобы учитель мог сам попробовать игру за 10 секунд).

---

### Task 8: Инструкция для владельца (`README.md`) и полная проверка

**Файлы:**
- Create: `README.md`

- [ ] **Step 1: Написать понятный `README.md` на русском** — как:
  1. Открыть и протестировать игру локально.
  2. За 5 минут создать бесплатный проект **Firebase**, включить **Realtime Database**, вставить правила из `firebase.rules.json` и скопировать ключи в `js/config.js`.
  3. Бесплатно выложить сайт по одной ссылке (GitHub Pages / Vercel / Firebase Hosting) и делиться им с коллегами.
  4. Самостоятельно добавлять новые слова, уровни, картинки и будущие наборы в `data/packs.js` и `data/cards.js`.
- [ ] **Step 2: Прогнать все автотесты** в `tests/test-runner.html` (через `browser` subagent) — убедиться, что все тесты `PASS`.
- [ ] **Step 3: Интерактивно проверить всю игру в браузере** (`browser` subagent):
  - Экран входа → создание комнаты → 2 вкладки (или бот) → лобби → переключение настроек.
  - Игровой стол (десктоп и узкий мобильный экран ~390px): бархатный 3D-стол, снег, ёлочки, читаемость карт, 3D-переворот.
  - Ложный `SNAP!` (блокировка 1,5 сек + уведомление).
  - Верный `SNAP!` в «Без учёбы», в «Учебном — Устно (`EN ↔ RU`)» и в «Учебном — 4 варианта (Таймер)».
  - Экран финала и реванш.
  - Проверка отсутствия ошибок в консоли браузера.

---

## Самопроверка плана

- **Покрытие спецификации:** вход/ссылка/код (Tasks 5–7), 2 режима с тизером «Дуэль» (Task 6–7), оба формата (`Без учёбы` / `Учебный`) + `A1/A2/B1` (Tasks 1–2, 6–7), оба способа проверки перевода (`Устно` с `EN/RU` у Хоста и `4 варианта` с таймером 10 сек) (Tasks 2, 6–7), переключатель `Только EN / Слово + иллюстрация` (Tasks 6–7), длины `14/26/38` с переворотом открытой стопки и кратностями `4/2` (Task 2), ложный SNAP `1,5 сек + 1 карта` (Task 2, 6–7), единая сгенерированная рисовка `assets/cards/` с пробой 4 карточек (Tasks 3–4), задел под платные паки (`access/isLocked`) (Task 1, 6), CSS 3D зелёный бархатный стол + снег + ёлочки (Task 6), Firebase RTDB + правила + памятка (Tasks 5, 8).
- **Согласованность имён:** `PACKS`, `CARDS`, `DEFAULT_SETTINGS`, `buildDeck`, `flipTopCard`, `applySnap`, `buildQuizOptions`, `toggleQuizLanguage`, `resolveOralQuiz`, `resolveChoiceQuiz`, `checkWinner`, `finishByHost`, `claimSnap` совпадают между всеми задачами.
- **Пропорциональность:** план компактный, однозначный, без «воды» и без дублирования реализации.
