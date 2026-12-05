# Decisions

Quick decisions for Math Lab. Records that need more space go in `decisions/`.

## 2026-11-25-001 Static single-page app on GitHub Pages, with no backend in v1
**Status:** Accepted (confirmed by the parent 2026-12-05)
**Deciders:** Claude, parent
**Context:** Hosting has to be free. GitHub Pages serves static files only.
**Instead of:** Supabase/Firebase from day one, or a self-hosted server. Cloud sync stays an optional later add-on behind a `SyncProvider` interface (ARCHITECTURE §8).

## 2026-11-25-002 Homework and results travel as compressed links, not stored on a server
**Status:** Accepted (confirmed by the parent 2026-12-05)
**Deciders:** Claude, parent
**Context:** Without a backend, assignments must reach the kid's device and results must come back. An assignment holds only the generator settings and a seed, so it fits in a URL. The kid's device regenerates the problems from it.
**Instead of:** JSON files committed to the public repo (would expose kids' data), manual file export/import only, or a cloud backend.

## 2026-11-25-003 Seeded, reproducible randomization for every problem
**Status:** Accepted
**Deciders:** Claude
**Context:** Problems must be random but resumable and gradeable without storing them, and siblings can get different numbers for the same assignment.
**Instead of:** `Math.random()` with the generated problems stored in the assignment.

## 2026-11-25-004 Stack: TypeScript + React + Vite, SVG visuals, hash routing
**Status:** Accepted (confirmed by the parent 2026-12-05)
**Deciders:** Claude, parent
**Context:** Mainstream, well-supported tools for a one-person project. SVG is enough for ten-frames, blocks and number lines. Hash routing avoids the GitHub Pages 404 problem on deep links.
**Instead of:** Svelte/Vue (smaller ecosystems for drag and drop and animation), Phaser or a canvas game engine (too heavy for these visuals, worse accessibility), history routing with a 404.html hack.

## 2026-11-25-005 Original games inspired by visual-strategy teaching, no Tang Math clones
**Status:** Accepted
**Deciders:** Claude
**Context:** Tang Math games are commercial products. The teaching ideas (number bonds, making ten, decomposition) are common and free to use; the game names, rules, art and puzzle sets are not.
**Instead of:** Recreating specific Tang games.

## 2026-12-05-001 Dyscalculia-first teaching, starting with the crossing-tens foundations
**Status:** Accepted
**Deciders:** parent, Claude
**Context:** Both kids are in 3º Primaria with foundation gaps; they count on their fingers when crossing tens, and one or both may have dyscalculia. The design follows CPA with fading support, 5/10 structure, partners of 10, then bridging through 10. Track A comes before the 3º curriculum content. See `docs/LEARNING.md`.
**Instead of:** Following the 3º curriculum order (carrying, tables) straight away.

## 2026-12-05-002 Mastery = accuracy + independence + fluency, with response time logged silently
**Status:** Accepted
**Deciders:** Claude
**Context:** The parent asked how progress would be tracked. Accuracy alone can't tell knowing from counting. Response time and support level per attempt can, and they make "counting suspected" visible to the parent. Kids never see a timer.
**Instead of:** Accuracy-only mastery, or visible speed drills.

## 2026-12-05-003 Effort currency (gems) separate from mastery (stars); no sibling competition
**Status:** Accepted
**Deciders:** Claude (the parent asked for heavy gamification)
**Context:** The kid who struggles more must still earn a lot. Stars stay an honest measure of learning and are what unlocks the map. Siblings cooperate on a family goal; no leaderboards, lives or resetting streaks. See `docs/GAMIFICATION.md`.
**Instead of:** A single score, a sibling leaderboard, daily streaks.

## 2026-12-05-004 Shared tablet with local profiles; spoken and written UI in es-ES by default
**Status:** Accepted
**Deciders:** parent
**Context:** One tablet, a profile per kid (avatar, optional picture password), parent PIN. Spain: decimal comma, Spanish vocabulary, *casita* division, and the school's column-subtraction method chosen in settings.
**Instead of:** One device per kid or accounts; Latin American Spanish.

## 2026-12-05-005 Free mode with self-directed practice and a "¿Cómo se hace?" strategy explainer
**Status:** Accepted
**Deciders:** parent, Claude
**Context:** The parent wants the kids to tackle what's hard on their own. Free mode has three doors (map, *Lo que me cuesta*, *Laboratorio*) and a "¡Me cuesta!" button that is rewarded, not penalized.
**Instead of:** Only parent-directed homework plus a random drill.

## 2026-12-05-006 Teach both column-subtraction methods
**Status:** Accepted
**Deciders:** parent
**Context:** The kids' school teaches both *"me llevo una"* (equal additions) and borrowing. Both get a block model and an animation, and both are graded as correct.
**Instead of:** One method chosen in settings.

## 2026-12-05-007 Android tablet target; parent-set daily time and play days
**Status:** Accepted
**Deciders:** parent
**Context:** The shared tablet is Android (Chrome, PWA, vibration, Google TTS). The parent picks a daily time per kid from 15/30/45/60 minutes and the play days (weekdays or every day). The weekly target follows the play days. Homework is outside the time budget.
**Instead of:** Free-form minutes and a "4 days a week" target.

## 2026-12-05-008 IndexedDB through `idb`, with two levels of versioning
**Status:** Accepted
**Deciders:** Claude
**Context:** Most stores are queried per kid (`profileId` index), and deleting a profile or importing a backup must touch several stores in one transaction. `idb` (a ~1 kB promise wrapper) gives indexes and multi-store transactions; `idb-keyval` does not. Structure changes bump `DB_VERSION`; each record also carries `v`, and record migrations run at startup and on import, so old backups always restore. All stores from ARCHITECTURE §6 exist from DB v1.
**Instead of:** `idb-keyval` (no indexes), Dexie (larger, more than needed yet).

## 2026-12-05-009 A small in-house hash router
**Status:** Accepted
**Deciders:** Claude
**Context:** The app has a handful of routes and needs hash URLs only (DECISIONS 004). About 40 lines with `useSyncExternalStore` cover it and keep dependencies down.
**Instead of:** react-router. Revisit if routes need nested layouts or loaders.

## 2026-12-05-010 Okabe–Ito palette with shape cues and a bundled Atkinson Hyperlegible font
**Status:** Accepted
**Deciders:** Claude
**Context:** The two 5-group colours are blue `#0072B2` (filled circles) and orange `#E69F00` (ringed squares), so they stay distinct with colour-vision deficiencies and in greyscale. Atkinson Hyperlegible has very distinct digits and is bundled with the app (no font requests at runtime). Light/dark and reduced motion follow the system unless the parent forces them.
**Instead of:** A brand palette checked only by eye; Google Fonts at runtime.

## 2026-12-05-011 Picture password is 3 of 9 in any order; a forgotten PIN is reset with an adult question
**Status:** Accepted
**Deciders:** Claude
**Context:** Order-insensitive is easier for 8-year-olds and is still enough to stop a sibling entering by accident. Without accounts there is no "email me a reset"; a two-digit multiplication (e.g. 23 × 17) lets an adult create a new PIN without losing data. Neither is security against an adult (ARCHITECTURE §6).
**Instead of:** Ordered sequences; no reset (the parent area would be lost for good).

## 2026-12-05-012 Per-kid limits live in `settings`, language lives in the profile
**Status:** Accepted
**Deciders:** Claude
**Context:** Daily time and play days are parent-controlled, so they sit in `settings` under `kid:<profileId>` as ARCHITECTURE §6 lists, apart from what the kid sees. Each profile has its own language for kid screens; the parent area and picker use the tablet's language.
**Instead of:** Storing limits inside the profile record.

## 2026-12-05-013 App updates wait for a tap and never appear mid-game
**Status:** Accepted
**Deciders:** Claude
**Context:** An automatic service-worker update reloads the page, which would interrupt a kid in a game. The "new version" toast only shows on the profile picker and in the parent area.
**Instead of:** `registerType: 'autoUpdate'`.

## 2026-12-05-014 Skill ids follow the ladder (A1…A11); generators carry their constraints as checkers
**Status:** Accepted
**Deciders:** Claude
**Context:** The docs name skills by ladder id, and parents and tests read them that way. Each generator exposes `constraints(problem, params)`, which the property tests run over 1,000 seeds per level, so the guarantees ("crosses ten", "no zero parts") are code, not comments. The builder's `paramsSchema` waits for Phase 3.
**Instead of:** Dotted ids like `add.within20.bridge10`; constraints only inside `generate`.

## 2026-12-05-015 Strategy traces are checked arithmetic, and replays and narration are built only from them
**Status:** Accepted
**Deciders:** Claude
**Context:** Every step (`gap`, `split`, `add`, `sub`…) is verified by `verifyTrace`, including that make-ten steps chain (the split uses the gap, the first step reaches 10). The "¡Vamos a verlo!" replay and its spoken sentences are generated from the trace through i18n templates, so what a kid sees and hears is what the engine proved.
**Instead of:** Hand-written explanation text per game.

## 2026-12-05-016 Mastery and support details for Phase 1
**Status:** Accepted
**Deciders:** Claude
**Context:** Stars need at least 10 attempts in the window of 20; ⭐3 uses the median latency of correct, independent answers. A new skill starts at the `objects` level (error-free start) and adapts per skill (two misses down, five fast correct up, "fast" = under 1.5 × the fluency threshold). Counting detection: least-squares slope of latency against the problem's counting gap > 300 ms per count, plus a median over 1.5 × the kid's easy-fact baseline; it needs 8 correct answers over 3 different gaps. All of these are named constants, easy to tune after watching real use.
**Instead of:** Stars from the first few answers; one global support level.

## 2026-12-05-017 One answer per problem; a mistake leads to the replay and a similar problem
**Status:** Accepted
**Deciders:** Claude
**Context:** Letting the kid tap again until right would turn the game into guessing and pollute the attempt log. After a wrong answer the replay plays, then a similar problem (same whole, or same kind) is inserted, at most 5 extra per round so a hard day never feels endless. In Puente del Diez the "how many to 10?" step allows retries (counted as hints), because it is scaffolding, not the answer.
**Instead of:** Retry until correct; skipping to the next problem.

## 2026-12-05-018 Rewards: rules as data; combo pauses; no "wrong" sound
**Status:** Accepted
**Deciders:** Claude
**Context:** Gems: 2 right, 1 tried, 1 for watching a replay, 2 for "¡Me cuesta!", +5 every 5-answer combo, star bonuses. ×0.5 on 3-star skills outside reviews, ×1.5 on skills flagged hard. XP levels grow by 50 per level from 100. All numbers live in `core/rewards/rules.ts`. Sounds are synthesized (no files) and there is no sound for a wrong answer.
**Instead of:** Hard-coded amounts in the UI; an error buzzer.

## 2026-12-05-019 First three islands and how they open
**Status:** Accepted
**Deciders:** Claude
**Context:** With only two games in Phase 1, the islands are Bahía de los Amigos (A3, A4: Amigos del 10), Cala de los Pares (A5: Amigos del 10) and Isla del Puente (A8, A9: Puente del Diez). An island opens when every skill of the previous one has a star. Isla de los Dedos (A1–A2) waits for Flash de Puntos in Phase 2. Until the placement test exists, the parent can open all islands per kid.
**Instead of:** Opening everything; making kids grind through skills they already know.

## 2026-12-05-020 Language switch with flags on the profile picker
**Status:** Accepted
**Deciders:** parent (requested), Claude
**Context:** The parent asked for a language selector with flags on the entry screen. It sets the tablet language (🇪🇸 Español / 🇬🇧 English, name always written next to the flag). Each kid's own language, set in the parent area, still applies inside their games and map.
**Instead of:** Language only inside the PIN-protected parent area.

## 2026-12-05-021 Try first, visual help after a pause (time delay)
**Status:** Accepted
**Deciders:** parent (proposed), Claude
**Context:** The parent saw the kids counting the empty cells without reading the problem. Every problem now starts with numbers only; at the picture and objects levels the model appears by itself after a delay the parent picks per kid (at once, 3, 5 or 8 s, or only on request; default 5 s). There is no visible countdown. The attempt records the support actually used (`numbers` if answered before the help) and the level offered (`offered`), so stars stay honest and adaptation still works per level. This follows *constant time delay*, an evidence-based practice for math facts with learning difficulties.
**Instead of:** Showing the model at once (invites counting), or a separate "hard mode".

## 2026-12-05-022 Bonus gem for answering before the help
**Status:** Accepted
**Deciders:** parent (asked for "more rewards" for the harder way), Claude
**Context:** A right answer given before any help appeared earns +1 gem (`no-help`), on top of the usual 2. It rewards trying from memory without punishing anyone who needs the picture: wrong answers and answers with help still earn the same as before.
**Instead of:** A separate hard mode with its own rewards.

## 2026-12-05-023 Answers by tapping, keypad or keyboard
**Status:** Accepted
**Deciders:** parent, Claude
**Context:** A physical keyboard (tablet cover or laptop) always works: digits fill the answer box, Backspace deletes, Enter checks; with choices on screen, typing a choice that no other choice starts with answers at once. Per kid, the parent can switch from "pick from options" to "type the number" (on-screen keypad), which removes guessing among four options.
**Instead of:** Taps only.

## 2026-12-05-024 Puente del Diez: help adds the frames, it never takes the answer away
**Status:** Accepted
**Deciders:** Claude
**Context:** Browser testing showed that switching to a guided "how many to 10?" step when the help appeared threw away what the kid was typing. Now the help adds the two frames (and, at objects level, optional counter moves that build the bridge) while the answer stays available. The full strategy is still taught in the replay after a mistake, and a right answer shows "8 + 5 = 10 + 3 = 13".
**Instead of:** The guided gap question at the picture level.

## 2026-12-05-025 Speech prefers on-device voices; the parent area can test the voice
**Status:** Accepted
**Deciders:** Claude
**Context:** Desktop Chrome's "Google …" voices are online and can fail silently; on Android the Google voices are on-device. Voice choice now prefers local voices. "Probar la voz" reports the voice in use, the number of voices, whether speech actually started, and engine errors.
**Instead of:** Preferring any voice named Google.

## 2026-12-05-026 Help stays once shown; twice the options before the help
**Status:** Accepted
**Deciders:** parent, Claude
**Context:** The parent asked that the problem show with its options first, and the help appear by itself after the delay and stay; tapping "Ver ayuda" also keeps it on screen (no more 2.5 s peek). The parent picks per kid between "after N seconds" and "only when asked" (the existing "Ayuda visual" setting). At the adaptive `numbers` level help only comes on request. Before the help, 8 options are shown (harder to guess from memory); once the help is on screen they shrink to 4, a subset that keeps the answer and the most tempting distractors.
**Instead of:** A temporary peek; the same 4 options throughout.
