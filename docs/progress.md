# Progress Ledger — plan: docs/superpowers/plans/2026-12-20-winter-snap-stage1.md

Environment notes:
- `node` and `git` are not installed on PATH; project runs as zero-dependency static HTML/CSS/JS ES modules.
- Testing uses `tests/test-runner.html` opened in browser (or verified via browser subagent).
- Strategy: Build complete playable Stage 1 + tests + 4 style-sample card illustrations FIRST (Task 3 checkpoint), then pause for user style approval before batch-generating remaining 56 card illustrations (Task 4).

## Rulings
- Pre-flight: `data/packs.js`, `data/cards.js`, `js/game.js`, `js/firebase.js`, `js/app.js` interfaces match plan cleanly.
- Order ruling: Execute Tasks 1 → 2 → 5 → 6 → 7 → 3 → 8 (pause before Task 4 batch art) so the user immediately gets a playable game and 4 style samples without spending generation budget on 56 cards before approving the style. Cost if wrong: none — UI renders clean festive fallback badges wherever an image file isn't generated yet.
- Asset format ruling: `image-generator` outputs `.jpg` (lighter for mobile phones too), so `data/cards.js` uses `assets/cards/<id>.jpg`. Cost if wrong: trivial 1-line extension change.

## Completed Tasks
- Task 1: complete (`data/packs.js`, `data/cards.js` — 60 cards, `tests/test-runner.html`, `tests/game.test.js`)
- Task 2: complete (`js/game.js` — fixed defensive `cloneState` guard for missing `settings`; verified 15/15 PASS in browser)
- Task 5: complete (`js/config.js`, `js/firebase.js` with Firebase RTDB + DemoBackend BroadcastChannel/bot, `firebase.rules.json`)
- Task 6: complete (`index.html`, `styles/theme.css`, `styles/table.css` with mobile equal card heights & compact header, `js/audio.js`)
- Task 7: complete (`js/app.js` — verified live entry, lobby, bot, flip, false SNAP 1.5s penalty, card transfer, mobile 390×844)
- Task 3: complete (4 style-sample illustrations copied to `assets/cards/`: `hp-boy-wizard.jpg`, `hp-owl.jpg`, `ha-clever-boy.jpg`, `ha-cheese-pizza.jpg`) — **CHECKPOINT: awaiting user style approval before Task 4**
- Task 8: complete (`README.md`, browser verification: 15/15 PASS, zero JS errors)

## Next Step (on resume)
- Done: v3 **Real Three.js 3D Diorama Table** live in `index.html` with dynamic `import('./table3d.js')`, 2D offline fallback, 24k hammered gold foil photo card rims (`assets/scene/gold-foil.jpg`) + animated GLSL specular shimmer, smooth rounded card geometry, luminous card faces, glowing 5-pointed yellow tree star, standing matte red velvet Santa sack w/ white fur ruffle + striped candy cane, sculpted organic reindeer & Rudolph w/ curved tapered antlers + protruding golden bells, physical 3D closed deck stacks w/ layered paper edges & crystal 6-pointed snowflake card backs, jewel-like ruby/gold `SNAP!` button, unified Option A player capsules (top & bottom + standalone `SNAP!`), `pauseOnMatch` lobby option, clean quiz overlay (no SVG placeholder icons in word quizzes), live SomaFM Christmas Radio + precision `%` volume slider, Feedback modal (`submitFeedback`), mirrored front/back cottage gable festive decorations, clean lowered front gable window, right-side wall window removed, 3D snowman Easter egg shifted beside the rear lower window, and original `winter-london-bg.jpg` backdrop preserved.
- Done: **36/36 image card illustrations COMPLETE (100% full-bleed `864×1152`, 0 cream borders!)** in `assets/cards/` + `READY_CARD_IMAGES` (`data/cards.js`), verified `36/36` HTTP 200 & `12/12` tests passing:
  - **A1 (12/12):** `hp-boy-wizard`, `hp-owl` (regenerated full-bleed), `hp-hat`, `hp-scarf`, `hp-broom`, `hp-castle`, `ha-clever-boy`, `ha-cheese-pizza`, `ha-tree`, `ha-gift`, `ha-house`, `ha-sled`.
  - **A2 (12/12):** `hp-girl-witch`, `hp-redhead-friend`, `hp-wand`, `hp-candle`, `hp-potion`, `hp-frog`, `ha-tall-burglar`, `ha-short-burglar`, `ha-paint-can`, `ha-toy-car`, `ha-bauble`, `ha-pigeon-lady`.
  - **B1 (12/12):** `hp-mirror`, `hp-chess`, `hp-stag`, `hp-key`, `hp-quidditch-ball`, `hp-beard-wizard`, `ha-blueprint`, `ha-fireplace`, `ha-alarm`, `ha-suitcase`, `ha-wreath`, `ha-turtle-doves`.
- Done: Cleanup of 10 unused demo & legacy 2.5D files (`4.49 MB` freed); `assets/scene/` holds only `gold-foil.jpg` and `winter-london-bg.jpg`.
- Done: **Live Firebase Realtime Database connected & verified!** Project `tap-and-teach` (`europe-west1`, Belgium), rules from `firebase.rules.json` published, Web app `winter-snap` registered, keys saved in `js/config.js`. Verified live: badge `Онлайн (Firebase)`, room creation (`CCXT`), live feedback write (`feedback/`), `0` console errors, `0/26` failed requests.
- Remaining next step: Publish static folder to **Netlify Drop** (`app.netlify.com/drop`) or **GitHub Pages** for one shareable online link, then run a live 2-device test (PC + phone).
