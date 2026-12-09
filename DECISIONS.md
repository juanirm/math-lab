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

## 2026-12-05-027 Five islands, and islands never close
**Status:** Accepted
**Deciders:** Claude
**Context:** Phase 2 adds Isla de los Dedos (Flash de Puntos, A1–A2) before the Bahía, and Charca de las Ranas (Saltos de Rana, A11) after the Isla del Puente; Separa y Junta joins the Bahía (A3) and the Cala (A5), and Saltos de Rana's addition level joins the Puente (A8). Because a new island now comes first, an island stays open once reached: by stars, by having played its skills, by the Mapa del tesoro, or by the parent's "open all" switch (now its own field, so it no longer overwrites placement results).
**Instead of:** Recomputing unlocks only from stars, which would have locked kids out of islands they were already playing.

## 2026-12-05-028 Separa y Junta: exploring pays gems, the quiz is what counts
**Status:** Accepted
**Deciders:** Claude
**Context:** Finding a new way to split a number is exploration, not an answer, so it earns an `Explored` reward (1 gem) instead of an attempt; otherwise accuracy would be 100 % and stars meaningless. After finding them all, three "n = a + ?" questions from memory are recorded as real attempts, with the ladder of found splits as the delayed help.
**Instead of:** Logging every split as a correct attempt.

## 2026-12-05-029 Mapa del tesoro rules
**Status:** Accepted
**Deciders:** Claude
**Context:** Skills in order A1, A2, A3, A4, A5, A8, A9, A11. A skill is fluent after 3 right answers each under twice its fluency time (one slip allowed: 3 of 4); two misses stop the test there. "No lo sé" is always there and counts as a miss without guessing. No help is shown and no stars are given: the result only opens the islands up to the one where it stopped. Offered on the map with "Ahora no"; the parent can ask for it again.
**Instead of:** A fixed-length test; awarding stars from placement.

## 2026-12-05-030 Lo que me cuesta picks flagged, inaccurate, counting and dusty skills
**Status:** Accepted
**Deciders:** Claude
**Context:** Score per skill: flagged "¡Me cuesta!" in the last 30 answers (+3), accuracy under 80 % (+2), counting suspected (+2), 3 stars but not practised for 7 days (+1). The top 3 make an 8-problem mixed session; with no data yet, the open skills with the fewest stars. Every answer counts as a hard skill (gems ×1.5).
**Instead of:** A random review.

## 2026-12-05-031 "¿Cómo se hace?" explains any a ± b up to 99 ± 99
**Status:** Accepted
**Deciders:** Claude
**Context:** Make-ten and back-through-ten now reach the next ten above (38 + 7 → 40 + 5; 42 − 7 → 40 − 5), plus split-tens (46 + 27) and jump-tens (52 − 27). All 20,000 combinations are checked against `verifyTrace` in a test. The replay draws a number line built from the same trace.
**Instead of:** Hand-written examples.

## 2026-12-05-032 Daily time and play days are enforced
**Status:** Accepted
**Deciders:** Claude (settings chosen by the parent since Phase 0)
**Context:** Play time is counted while a kid screen is visible and never shown. At the limit the current problem finishes, then the companion says goodbye; on a non-play day the map shows a rest screen. The parent PIN adds 15 minutes, and also opens a rest day. Homework (Phase 3) will not count. Note: the default play days are "weekdays", so kids see a rest screen on weekends unless the parent picks "every day".
**Instead of:** Settings without effect (Phase 1).

## 2026-12-05-033 Flash de Puntos always flashes
**Status:** Accepted
**Deciders:** Claude
**Context:** The quantity shows for 3 s, 2 s or 1.1 s by support level (objects, picture, numbers) and then hides; "Ver otra vez" is the help and is logged. A quantity that stays on screen can be counted, which is what the game exists to prevent.
**Instead of:** Keeping the picture visible at the objects level.

## 2026-12-06-001 Phones get their own layout (Pixel 9, ~412 px wide)
**Status:** Accepted
**Deciders:** User (asked for it), Claude (how)
**Context:** On a phone the tablet layout overflowed (the map header alone was 525 px wide), so everything looked too big. Under 600 px wide (or 500 px tall) `ui/phone.css` shrinks type, spacing, bubbles (72 px) and keys; targets stay ≥ 48 px. An upright phone gets a top-to-bottom map (x and y swap), a two-row game bar, Puente's frames stacked, and a narrower frog line drawing. Avatars and the companion scale through `--ui-scale`. The map greeting now fades after 5 s on every size so it never hides an island.
**Instead of:** A plain zoom-out (tiny targets) or a separate phone app.

## 2026-12-06-002 Homework blocks are answer-only exercises or a game round
**Status:** Accepted
**Deciders:** Claude
**Context:** A block is N problems of one skill (5/10/15/20) or one map stage played for 5 or 10 rounds, each with a support level (adaptive or fixed) and help on or off. Help off means numbers only, no picture. The "strategy" mode (fill in the steps) from DESIGN §3.4 is left out for now: after a mistake the replay already shows the steps. The parent's extra reward is gems (0/10/20/50) on top of a 10-gem homework bonus; stickers wait for the album.
**Instead of:** Building strategy mode and stickers before the kids have used homework at all.

## 2026-12-06-003 Each kid gets their own seed; links carry a checksum
**Status:** Accepted
**Deciders:** Claude
**Context:** Assigning (on the tablet or by opening the link) stores a copy keyed `<assignmentId>:<profileId>`, so doing it twice changes nothing, with the seed mixed with the kid's id so siblings get different numbers. Links are `JSON → lz-string (URL-safe)` plus a 4-character checksum and are fully validated before use; a typical homework link is about 460 characters and a results link about 610, both fine for a QR code. Results include the blocks and the kid's seed, so the parent's phone can rebuild every missed problem without having the assignment.
**Instead of:** One shared seed per assignment; trusting incoming links.

## 2026-12-06-004 Homework never uses play time and is open on rest days
**Status:** Accepted
**Deciders:** Claude (GAMIFICATION §6 already said homework doesn't count)
**Context:** The time counter pauses on the homework route, and pending homework shows as a quest on the map and on the rest screen.
**Instead of:** Blocking homework at the time limit.

## 2026-12-06-005 Real rewards: requests hold gems, the PIN spends them
**Status:** Accepted
**Deciders:** Claude
**Context:** The parent creates rewards with a gem price. The kid taps "¡Lo quiero!" if the spendable gems (balance minus pending requests) cover it; a grown-up approves at once with the PIN or later in the parent area. Approval writes one negative ledger entry (`redeemed`, idempotent by request id); declining spends nothing. Gems still never go down as a penalty: only the kid's own purchase spends them. Requests live in a new `redemptions` store (DB version 3).
**Instead of:** Deducting at request time and refunding on decline.

## 2026-12-06-006 The parent report shows evidence, printable as a PDF
**Status:** Accepted
**Deciders:** Claude
**Context:** Per kid: play minutes for the last 14 days, then each practised skill in ladder order with best stars, accuracy and "no picture" share over the last 20, typical time, an 8-week trend of the median time for correct answers without help (with "getting faster/slower" at ±15 %), the counting flag and the "¡Me cuesta!" count, plus homework results. "Imprimir o PDF" uses the browser's print dialog with print styles; "Descargar datos" saves the same data as JSON. It states that it is not a diagnosis.
**Instead of:** Generating a PDF in the app (a large library for the same result).

## 2026-12-06-007 Saltos de Rana shows the friendly hops after every right answer
**Status:** Accepted
**Deciders:** user
**Context:** Arches only appeared when the kid tapped lily pads, so a kid who answered straight away never saw the jumps. Now, after a right answer, the frog finishes the trip the friendly way from wherever it is (to the next ten, then on), one arch with "+n" per hop, 600 ms apart, before the next problem.
**Instead of:** One small arch per number crossed (nudges towards counting by ones, LEARNING §2), or only making the existing arches bigger.

## 2026-12-06-008 Phase 4 is derived from the attempt log and the ledger, with one collection record per kid
**Status:** Accepted
**Deciders:** Claude
**Context:** Daily quests, quest progress, the weekly target, companion growth and the family goal are all computed from the attempt log and the gem/XP ledger, so nothing can drift or be lost. What can't be derived (stickers, items bought, what the companion wears, chests opened, trolls beaten, the growth stage already celebrated) lives in one record per kid in the `cache` store (`<profileId>:collection`), which is deleted with the profile and kept in backups. Gem payments use stable ledger ids (`quest:…`, `chest:…`, `shop:…`), so a double tap or a reload never pays twice. No database version change.
**Instead of:** A new store per feature, or using the unused `quests` store for state that is really a collection.

## 2026-12-06-009 Quests, chests and stickers: small, seeded, no duplicates
**Status:** Accepted
**Deciders:** Claude
**Context:** Three quests a day from five kinds (right answers, rounds, before the help, "Lo que me cuesta", a game on an open island), seeded by kid and day; each pays 5 gems and 10 XP when the kid taps "Recoger". All three done opens the day's chest; a full week (5 or 7 slots, from the play days) opens the week's chest, and last week's stays claimable. Chests hold seeded gems plus one sticker the kid doesn't have yet from the open islands; when none are left they hold more gems. Album: 5 common stickers per island, a rare troll sticker per island, and 6 rare homework stickers (one per finished homework). Emoji are placeholders.
**Instead of:** Random duplicates and trading, or quests that need reading long text.

## 2026-12-06-010 The shop is the kid's own choice; the home island and the house share one screen
**Status:** Accepted
**Deciders:** Claude
**Context:** Clothes (head, face, neck) for the companion and things for its house and garden, bought with gems and no PIN (only cosmetic, and gems held by pending real-reward requests can't be spent). Some items appear from a kid level, so level-ups bring new things. "Mi isla" shows the garden island with the companion and the house below, with a wardrobe and a list to put things out or away. Items sit at fixed spots for now.
**Instead of:** Drag-and-drop placement, or asking the parent to approve every purchase.

## 2026-12-06-011 Trolls: six blocks, ten problems, you can't lose
**Status:** Accepted
**Deciders:** Claude
**Context:** Each island's troll opens when every skill on it has a star. It's a mixed review of the island's skills (source `review`): each right answer knocks a numbered block off; after ten problems with blocks left it "goes off to rest" and comes back later. The first win puts its rare sticker in the album and gives a troll chest; later wins pay the normal round gems.
**Instead of:** Lives, a timer, or a lose screen.

## 2026-12-06-012 Companion growth and the family goal
**Status:** Accepted
**Deciders:** Claude
**Context:** The companion grows at 7, 21 and 50 days played (any day with an answer): a bit bigger, a second leaf, spots, then a glow and a star; each stage is celebrated once on the map. The family goal adds every kid's XP together (300 XP per piece) to build a lighthouse, a ship and a castle; it only ever shows the total.
**Instead of:** Growth that depends on gems spent, or showing which kid added more.

## 2026-12-06-013 Three eggs, ten creatures, one shared body
**Status:** Accepted
**Deciders:** user (3 eggs, 10 creatures), Claude (how)
**Context:** On day one the kid picks a sea, forest or sky egg; the sea egg holds 4 creatures and the others 3 each (10 in all, original designs). Which one hatches is seeded by kid and egg, so it can't be re-rolled by reloading. Every creature shares the same round body, face and feet and adds its own parts and colours, so moods, growth stages and worn clothes work the same for all. The creature is saved as `companion.kind`; kids who hatched before keep the original sea critter.
**Instead of:** Ten separate drawings (clothes and growth would need placing ten times), or letting the kid pick the creature directly (the surprise is the fun).

## 2026-12-06-014 "¿Cómo se hace?" moves on only when the kid taps
**Status:** Accepted
**Deciders:** user
**Context:** The step-by-step replay shows and reads one step, then waits for "Siguiente paso"; 🔊 reads the step again. The last step offers "Otra vez" and the continue button.
**Instead of:** Timed steps, which ran ahead of slower readers.

## 2026-12-06-015 Messages stay up long enough to read
**Status:** Accepted
**Deciders:** user (the problem), Claude (the rule)
**Context:** One rule in `src/juice/timing.ts`: a message stays at least 1 s + 90 ms per character (2.5 s minimum), and after a right answer the next problem waits for the spoken sentence to finish as well. The pace constants live in one place for tuning with the kids.
**Instead of:** A fixed time per screen, which was too short for long sentences.

## 2026-12-06-016 Tapping the companion on the map gives a spoken tip
**Status:** Accepted
**Deciders:** user
**Context:** Each tap picks one of 12 short tips or encouragements (strategies such as "+9 is +10 −1", or "slowly is fine") and reads it aloud; the bubble stays for its reading time. On wide maps the companion now sits in open water so it doesn't cover an island.
**Instead of:** A fixed greeting.

## 2026-12-06-017 Map art stays calm
**Status:** Accepted
**Deciders:** Claude
**Context:** Islands get irregular coastlines, shallows, beach and a green hill; the sea gets two layers of slowly drifting waves, rocks, a boat and gulls. Nothing flashes or moves fast, and the drift stops when reduced motion is on, so the map doesn't pull attention from the islands.
**Instead of:** Animated fish or splashing, which would distract.

## 2026-12-06-018 A new star waits for the kid's tap
**Status:** Superseded by 2026-12-07-008
**Deciders:** user
**Context:** The new-star celebration covers the screen, dimmed, until the kid taps the big star ("Toca la estrella para seguir"). Before, it stayed up for its reading time and lingered over the next problem.
**Instead of:** A timed toast.

## 2026-12-06-019 Answer gems: more without help, less as the skill gets easy
**Status:** Accepted
**Deciders:** user (the rule), Claude (the numbers)
**Context:** A right answer pays 2 gems, plus 2 more when the kid answered before any help appeared (was +1). The answer's pay is scaled by how easy the skill already is, from its best stars: ×1 at 0–1 stars, ×0.75 at 2, ×0.5 at 3 (reviews always ×1), and ×1.5 for skills flagged hard. The total is rounded once, never below 1. So a new skill without help pays 4, a mastered one 2.
**Instead of:** Only halving pay at 3 stars, which made most answers look the same (2 gems) to the kid.

## 2026-12-06-020 A parent guide inside the app
**Status:** Accepted
**Deciders:** user
**Context:** "Guía para padres" at the top of the parent area: one short section per feature (start, map, adaptive help, hard skills and the Lab, the companion, gems and collecting, real rewards, homework, report, time, the tablet, backups). Its text lives in the `guide` i18n namespace, so it changes with the features.
**Instead of:** A separate document outside the app.

## 2026-12-06-021 House and garden things can be moved
**Status:** Accepted
**Deciders:** user
**Context:** The kid drags things (touch or mouse) or moves them with the arrow keys; each item's spot is saved in the kid's collection record (`placed`), in % of the scene, kept inside its edges. Items without a saved spot use their default.
**Instead of:** Fixed spots.


## 2026-12-07-001 Track B lives in a second sea of five islands
**Status:** Accepted
**Deciders:** Claude
**Context:** Track B (B1–B9, place value) gets its own sea on the map, "Mar de las Decenas", after the Frog Pond: Isla de los Bloques (B1, B2), Faro de la Recta (B3, B4), Escalera de las Decenas (B5), Mercado del Cambio (B6, B7) and Castillo de los Miles (B8, B9). Each island has its troll and five stickers plus the troll's. A two-button switch above the map picks the sea once any Track B island is open; the map opens on the sea of the newest open island. Fog stays in sea A only.
**Instead of:** One long route with 10 islands, which doesn't fit a phone and mixes two ladders that a kid climbs in parallel.

## 2026-12-07-002 Column subtraction defaults to borrowing; the parent and the kid can switch
**Status:** Accepted (confirmed by the parent 2026-12-07)
**Deciders:** Claude, parent
**Context:** Both methods from DESIGN are built: *pedir prestado* (break 1 ten into 10 units, crossing out; borrowing through zeros works) and *me llevo una* (equal addition: 10 more on top, 1 more below in the next column). The default is borrowing, because it is the same move as the Tienda's "Romper 1 decena" trade, so the blocks and the notebook tell one story. The parent sets the kid's method in the profile ("Restas en columna"). The kid can change it on the first column of each subtraction in the Tienda, and in the Lab; that choice lasts for that problem.
**Instead of:** Only one method (many Spanish schools teach *me llevo una*, so a kid could be taught the other one at school), or asking every time.

## 2026-12-07-003 ¿Dónde Cae? pays closeness on top of the answer's gems
**Status:** Accepted
**Deciders:** Claude
**Context:** A drop on the empty 0–100 line counts as right within 5 (the problem's tolerance). On top of the normal answer gems, `REWARD_RULES.gems.drop` adds 4 for an exact drop, 3 within 2, 2 within 5 and 1 within 10; farther pays only the usual "tried" gem. There is no timer: the kid taps or drags, then presses Comprobar.
**Instead of:** Right/wrong only, which hides that 47 for 45 is a much better guess than 80.

## 2026-12-07-004 Placement climbs both tracks
**Status:** Accepted
**Deciders:** Claude
**Context:** Mapa del tesoro asks Track A first, then Track B from its bottom: B1, B3, B4, B5, B6, B7, B8, B9. Same rule per skill (3 right under twice the fluency time; 2 misses stop that track). B2 (counting by tens) is not asked: it counts as fluent when B4 (± tens) is. Islands open up to each track's first non-fluent skill. Kids placed before Phase 5 have no Track B result and keep sea B closed until they open it by playing, or the parent re-runs the placement.
**Instead of:** A separate Track B test, or opening all of sea B for fluent Track A kids.

## 2026-12-07-005 Rana and Puente grow to two digits
**Status:** Accepted
**Deciders:** Claude
**Context:** Bridging a decade (B5) reuses the Puente's frames with the tens drawn as rods on their own row above them (38 + 5 = 30 + 8 + 2 + 3), and the Rana's number line around the decade. B2, B4 and B7 are Rana levels on a line that jumps by tens; B7's compensation shows the round jump and the dashed fix-up jump back (47 + 29 → +30, −1).
**Instead of:** New games for every skill, when the same pictures already teach the move.

## 2026-12-07-006 Tienda column work: one digit at a time, one attempt per problem
**Status:** Accepted
**Deciders:** Claude
**Context:** In B6 and B9 column work the kid writes the answer column by column from the units; the carry or the borrow appears as a mark above the next column, and the blocks below follow each borrow. A wrong digit ends the problem with that answer (logged as one attempt, so mastery and the "lost-carry" or "place-slip" slip read the same as anywhere else), then the replay shows the whole column method.
**Instead of:** Logging every digit as its own attempt, which would inflate counts and confuse mastery.

## 2026-12-07-007 The Lab explains 2-digit sums with blocks, and any sum in columns
**Status:** Accepted
**Deciders:** user (the bug), Claude (the fix)
**Context:** "¿Cómo se hace?" used a number line for split-tens (38 + 27), which put 8 and 15 to the left of 30. Splitting into tens and units is now shown with base-ten blocks (tens together, units together, then 50 + 15). "En columna" shows any sum or subtraction up to 9.999 step by step on the notebook board, with the kid's subtraction method. Sums of ± a multiple of ten up to 50 use tens jumps on the line.
**Instead of:** Keeping the line and only fixing positions, which still doesn't show why tens go with tens.

## 2026-12-07-008 A new star is a side badge that leaves by itself
**Status:** Accepted
**Deciders:** user
**Context:** The full-screen star that waited for a tap (2026-12-06-018) still covered part of the problem and broke the flow. Now a small badge with the star and "¡Nueva estrella!" slides in at the right edge, stays about 3 s and slides out. No backdrop, no tap. The round summary still lists the new stars.
**Instead of:** The tap-to-close star, or a timed full-screen star.

## 2026-12-07-009 Puente's bridge always moves when the help is on screen
**Status:** Accepted
**Deciders:** user (the bug), Claude (the fix)
**Context:** At the objects level the kid moves the counters by tapping. At the picture and numbers levels nothing moved, so the bridge animated only sometimes. Now, once the help stays, the counters cross by themselves one at a time (0.45 s each) and the "= 40 + 3" step appears. With decades, the rods say "30 +" and, after the bridge, "30 + 10 = 40", so the step on the line above follows from the picture.
**Instead of:** Asking the kid to tap at every level, which the picture level is meant to fade out.

## 2026-12-07-010 Track C lives in a third sea that opens after the Frog Pond
**Status:** Accepted
**Deciders:** Claude
**Context:** Multiplication and division get their own sea, Mar de las Tablas, with five islands: Huerto de las Filas (groups and arrays), Isla de las Tablas Fáciles (×2, ×10, ×5), Isla de los Espejos (×4, ×8, ×3, ×6), Torre de los Trucos (×9, ×7, splitting arrays) and Merienda del Reparto (division). Its first island opens after the last Track A island, like sea B's, because the tables build on doubles and numbers to 20, not on place value. The map's sea switch shows every open sea.
**Instead of:** Chaining sea C after sea B, which would make a kid who knows the tables finish column subtraction first.

## 2026-12-07-011 Every table is taught from a table the kid already knows
**Status:** Accepted
**Deciders:** Claude
**Context:** The trace for each fact uses one trick: ×2, ×4, ×8 double (again); ×10 is "n tens"; ×5 is half of ×10; ×3 is ×2 + ×1; ×6 is ×3 doubled; ×9 is ×10 − ×1; ×7 is ×5 + ×2. The array shows the trick as coloured column bands, faded columns for what is taken away, and the wider gaps sit at the band edges. ¿Cómo se hace? picks the friendlier table (7 × 10 is "7 tens").
**Instead of:** Skip counting every table, which is slow for ×7 and ×9 and never becomes a fact.

## 2026-12-07-012 Placement climbs Track C too; C1 counts as known when C2 is
**Status:** Accepted
**Deciders:** Claude
**Context:** Mapa del tesoro asks Track C after Track B (C2 to C7) with the same rule per skill. Equal groups (C1) are not asked: a kid who reads arrays reads groups. Each track stops on its own, so a miss in Track A still leads on to Track C. Placements taken before Phase 6 leave sea C as it is.
**Instead of:** A separate tables test.

## 2026-12-07-013 The fact next door is its own slip
**Status:** Accepted
**Deciders:** Claude
**Context:** For × and ÷, an answer one row away in the table (6 × 7 → 36 or 48) is a "neighbour-fact" slip, shown in the report; the sum (13) is a wrong operation. Choices offer the neighbouring facts first, so the kid has to know the fact, not just its size.
**Instead of:** Lumping these with other wrong answers, which hides the most common table mistake.

## 2026-12-07-014 Stickers per island, not per table
**Status:** Accepted
**Deciders:** Claude
**Context:** Each Track C island has five stickers and a troll, like the other seas (30 more, 96 in the album).
**Instead of:** A sticker per table, which would give ×2 and ×10 as many as the hard tables and break the album's island sets.

## 2026-12-07-015 One flow for the three Track C games
**Status:** Accepted
**Deciders:** Claude
**Context:** Huerto de Filas, Tablas con Truco and El Reparto share one component: the problem in numbers, then the picture (time-delay help) that moves one beat at a time: a row counted, a step of the trick, a round dealt onto the plates. At the objects level each beat is a tap; at the picture level the beats play by themselves (as the Puente's bridge does now). The kid can answer at any moment. Choices stay the same for the whole problem so the buttons never move under a finger.
**Instead of:** Three separate games with their own rules, or making the kid finish the picture before answering.

## 2026-12-07-016 Division is exact, and the casita is the Spanish one
**Status:** Accepted
**Deciders:** Claude
**Context:** C7 goes from sharing on plates to the missing factor (6 × ? = 24) to the casita: dividend on the left, divisor in the corner on the right, quotient under the divisor. All divisions are exact with a quotient up to 10; remainders and longer division come later.
**Instead of:** The US long-division bracket, or remainders now.

## 2026-12-07-017 The help moves only when the kid taps "Siguiente paso"
**Status:** Accepted
**Deciders:** user (too fast), Claude (how)
**Context:** At the picture level the Track C pictures and Puente's bridge played by themselves, and the steps of a trick went by before the kid could read them. Now the help waits on every step for "Siguiente paso" at every level, like the replay after a mistake. The button keeps its place on screen, and arrays keep their natural cell size, so the picture doesn't grow or shrink between steps and nothing moves under the kid's finger. This replaces the auto-play part of 2026-12-07-009 and 2026-12-07-015.
**Instead of:** Slower auto-play, which is still too fast for one kid and too slow for another.

## 2026-12-07-018 Phase 7 is money (Track D), the first item of "Later"
**Status:** Accepted
**Deciders:** Claude (the user asked for "the next phase")
**Context:** DESIGN §6 ended at Phase 6. Its "Later" row lists money, time, fractions, worksheets and cloud sync. Money comes first: it is in the 3º curriculum, it reuses place value (B1) and subtraction as distance (A11), and it is everyday maths the kids already meet. Track D gets four skills (D1 count, D2 pay exactly, D3 cents, D4 change), two original games (El Mercadillo, La Vuelta) and a fourth sea of four islands with five stickers and a troll each, like 2026-12-07-014. The parent can still ask for time or fractions next.
**Instead of:** Time or fractions first, or printable worksheets.

## 2026-12-07-019 Money is counted in cents and written as Spain writes it
**Status:** Accepted
**Deciders:** Claude
**Context:** Every amount in the core is a whole number of cents, so the engine, the checks and the traces stay integer arithmetic. The UI writes amounts through Intl with the euro: 2,50 €, 3 € (whole euros without ",00"). The strategies are: count biggest first with a running total; pay with the biggest piece that still fits (with the euro's 1-2-5 pieces this is also the fewest pieces, tested for every price to 100 €); and give change by counting up to the next euro, 5 € and 10 € (3,40 € → 4 € → 5 €).
**Instead of:** Decimals in the core, or change by column subtraction.

## 2026-12-07-020 The placement test does not ask about money
**Status:** Accepted
**Deciders:** Claude
**Context:** Money is new at this age, so the test would only add questions that stop at the first island. The Mar del Mercado opens, like the other seas, after the Frog Pond, and starts at its first island. The parent can open islands by hand as before.
**Instead of:** A money track in Mapa del tesoro.

## 2026-12-07-021 Amounts with a comma are chosen or paid with coins, never typed
**Status:** Accepted
**Deciders:** Claude
**Context:** Typing 2,50 € on the number pad is a separate skill (where the comma goes). Counting a purse is answered by choosing an amount; paying and giving change are answered by putting coins and notes on the tray. In bosses, homework and practice the keypad setting falls back to choices for money problems. The purse offers the level's pieces up to the price and the next one up, so the kid has to see that it is too much; for change it offers pieces down to the smallest step of the price.
**Instead of:** A comma key on the number pad.

## 2026-12-07-022 Two money slips for the parent
**Status:** Accepted
**Deciders:** Claude
**Context:** The report names two new slips when they happen at least twice: "Se deja una moneda" (a total one piece off, counting or paying) and "El cambio le sale un euro de más o de menos" (5 € − 3,40 € as 2,60 €: euros and cents done apart). Change answered as price + paid is the wrong operation, as for subtraction.
**Instead of:** Only right or wrong for money.

## 2026-12-07-023 After money: time, measurement, fractions, then worksheets
**Status:** Accepted
**Deciders:** both (the user liked all the options on the "Later" list and left cloud sync out for now; Claude chose the order)
**Context:** DESIGN §6 now runs to Phase 11: 8 time (Track E), 9 measurement (Track F), 10 simple fractions (Track G), 11 printable worksheets. Time comes first: it is in the 3º curriculum, the kids meet clocks every day, and it reuses counting by fives (C1) and counting up (A11). Measurement then needs new pictures (ruler, scale, jugs), and fractions build on division (Track C). Worksheets add no new skill, so they can move earlier if the parent needs them. The 24-hour clock and cloud sync stay in "Later"; cloud sync is being discussed apart.
**Instead of:** Worksheets first (quick, but no new maths), or fractions before measurement.

## 2026-12-07-024 Times are minutes on a 12-hour dial, chosen or set on the clock
**Status:** Accepted
**Deciders:** Claude
**Context:** In the core a time is hour × 60 + minute with the hour from 1 to 12 (3:15 is 195), and a wait is plain minutes, so checks and traces stay whole numbers. Waits never go round past 12. Times are said the Spanish way (*las 3 y cuarto*, *la 1 menos 10*, from the next hour after the half) and written digital (3:15). Reading the clock and "how long" are answered by choosing; setting the clock by turning it, one step (30, 15 or 5 minutes) or one hour per tap, with the short hand following the long one like a real clock. In bosses, homework and practice the keypad falls back to choices for times, as for money. Choices stay on the minutes the skill uses, so a choice never gives itself away.
**Instead of:** Typing times with a colon key, or dragging the hands (hard to hit exactly on a tablet).

## 2026-12-07-025 The placement test does not ask about time
**Status:** Accepted
**Deciders:** Claude
**Context:** As with money (2026-12-07-020), time is new at this age. The Mar de las Horas opens after the Frog Pond and starts at its first island; the parent can open islands by hand.
**Instead of:** A time track in Mapa del tesoro.

## 2026-12-07-026 How the time help works, and four time slips
**Status:** Accepted
**Deciders:** Claude
**Context:** The clock help goes one step per tap like the other games: the short hand first (it has passed the number when the minutes are not zero), then the long hand counted by fives round the dial, then the time. When the kid sets the clock, the help clock is smaller and adds its hands one by one, so it never starts as a picture to copy; the problem card shows only the short hand. "How long" counts up on an open line, as the change does: to the o'clock, the hours, the minutes. "What time later" keeps the end as "?" until the last step. The parent report names four slips when they happen at least twice: hands swapped, an hour off (2:45 read as 3:45), the long hand's number read as minutes (the 4 as 4 minutes), and an hour taken as 100 minutes (3:40 to 4:15 as 75).
**Instead of:** A help that shows the answer clock at once.

## 2026-12-07-027 The help comes at the kid's own percentile, starting from an estimate for their age
**Status:** Accepted
**Deciders:** both (the user asked for age and a percentile; Claude chose the model)
**Context:** There are no published answer times by age for problems like these: only single-digit facts (about 1,3 s in 4º and 1,0 s in 6º in one study; 2–3 s in school fluency guides) and nothing for clocks, money or column work. So "A su ritmo" (the new default) starts from each skill's fluent time, adjusted about 13 % per year around 8½ (clamped to 0,7–1,6×), spread as a log-normal (σ 0,5: P75 ≈ 1,4×, P90 ≈ 1,9× the typical time). It then moves to the kid's own times on that skill, last 40 answers, fully after 15. Answers with help and wrong answers count as "not solved by then" (Kaplan–Meier), so help that comes earlier can't pull it earlier still: the moment help came is now stored with each attempt. Between 2 and 30 seconds. The fixed delays stay as options and existing profiles keep their stored choice.
**Instead of:** A fixed table of times per age (it would be made up), or the plain percentile of the kid's times (helped answers would make the help come sooner and sooner).

## 2026-12-07-028 Birth month and year only, and the parent is told nothing leaves the device
**Status:** Accepted
**Deciders:** user
**Context:** The age only needs month precision, so the form asks for month and year (both or nothing) and never the day. It is stored in the kid's settings on the device; it is not in homework or result links, only in a backup the parent makes. The form says so in a highlighted note: everything in the app stays on the device. Without it the estimates use 8½.
**Instead of:** A full date of birth, or a school year.

## 2026-12-07-029 The report lists what takes longest compared with the kid's age
**Status:** Accepted
**Deciders:** Claude
**Context:** A new report card, "Lo que más tiempo le lleva", lists up to five skills whose typical time (right answers without help, last 20, at least 5) is at least 1,2× the estimate for the kid's age, slowest first, with both times and the three specific problems that take longest (at least 2 answers each), written as the kid saw them (7 × 8, 3:45, 2,50 €). Problems that need their picture to make sense (place value, counting) are left unnamed. It says plainly that the estimate is a guide.
**Instead of:** Ranking by raw time (long problems would always top it), or a percentile against other kids (no data).

## 2026-12-07-030 Geometry is Phase 9, on two seas; measurement and fractions move down one
**Status:** Accepted
**Deciders:** both (the user asked for geometry as the next phase, on what their kid studies now; Claude chose the shape of it)
**Context:** The kid is studying kinds of line, angles, polygons, triangles and quadrilaterals, so Track F is geometry and comes before measurement (now Phase 10, Track G), fractions (11, Track H) and worksheets (12). Six skills climb in order: F1 kinds of line, F2 two lines, F3 angles, F4 polygons, F5 triangles, F6 quadrilaterals. They sit on two seas so each stays short: Mar de las Líneas (F1–F3, game El Lápiz Mágico) and Mar de los Polígonos (F4–F6, La Ciudad de las Formas), three islands each with four levels from easy to hard: upright figures, then turned or irregular ones, then "find" levels where the kid taps the right picture. Extra levels (count vertices, right corners, parallel sides) are for practice and homework.
**Instead of:** One long sea, or keeping measurement as Phase 9.

## 2026-12-07-031 The placement test does not ask about geometry
**Status:** Accepted
**Deciders:** Claude
**Context:** Geometry is about names and properties, not fluency, and it is being taught now, so a test would add minutes and tell little. The Mar de las Líneas opens after the last island of the first sea, like the other seas, and starts at its first island; the Mar de los Polígonos opens once the angles island (Faro de la Escuadra) has its stars, because triangles and quadrilaterals are named by their angles. The parent can open islands by hand.
**Instead of:** A geometry track in Mapa del tesoro.

## 2026-12-07-032 Shapes are drawn by the app and named by measuring them
**Status:** Accepted
**Deciders:** Claude
**Context:** Every figure is built from numbers (points, bends, line ends) and every answer comes from classifiers that measure it (angles, equal sides, parallel sides), so a problem can never show one shape and expect another name. Answers are numeric codes for names, so checking, traces, stars and the report work as for every other track. Corners within 8° of a right angle but not right are never drawn, so a kid's eye is never asked to tell 85° from 90°. Triangle lengths are whole centimetres. Quadrilaterals get their most exact name: a square is a *cuadrado*, not a rectangle or rhombus; the family question (parallelogram, trapezium or trapezoid) is asked separately. Spanish school names are used: *trapecio* has one pair of parallel sides and *trapezoide* none.
**Instead of:** Hand-drawn shape lists, or accepting every true name (a square as a rectangle), which would make the choices confusing at this age.

## 2026-12-07-033 How the geometry help works
**Status:** Accepted
**Deciders:** Claude
**Context:** The help draws on the figure one step per tap, as in the other games: line ends (dot or arrow), the lines stretched until they meet or don't, the corner of a sheet of paper to compare angles (the tool the kid has at school), the sides numbered, equal sides ticked, parallel sides in the same colour, right corners marked. In "find" levels the help draws the same marks on every picture, so it never points at the answer. In landscape the figure sits beside its help and choices.
**Instead of:** A help that names the shape at once, or highlighting the right picture.

## 2026-12-07-034 Two geometry slips in the report
**Status:** Accepted
**Deciders:** Claude
**Context:** The report names two slips when they happen at least twice: a turned shape called by another name (a turned square called a rhombus, a turned rectangle a rhomboid, perpendicular lines called secant), and miscounted sides (one too many or too few). The wrong choices offered include the turned-shape name and the counts one off, so the slip can show up.
**Instead of:** Only counting wrong answers.

## 2026-12-07-035 More time counts from now, time on the goodbye screen doesn't count, and the parent can lift the limit for the day
**Status:** Accepted
**Deciders:** both (the user reported having to give time several times and asked for "unlock for today"; Claude found the causes)
**Context:** Two bugs made "more time" need several PINs: play time kept counting while the goodbye screen was up, so each 15 minutes could already be used; and inside a game the goodbye stayed up even after time was added, until the kid left and came back. Now time only counts while play is allowed, extra time is 15 minutes from the moment it is given (whatever was played past the limit), and a game goes back to play as soon as time is added. After the PIN the parent chooses "15 minutos más" or "Sin límite por hoy"; the unlock also opens a rest day and ends at midnight.
**Instead of:** Adding 15 minutes to the old total, or a separate unlock in the parent area.

## 2026-12-07-036 A one-time explanation for each topic, open again from the game
**Status:** Accepted
**Deciders:** both (the user asked for it; Claude chose the form)
**Context:** The first time a kid opens a level of a skill they have never answered, "¿Cómo va esto?" comes first: the idea in a sentence or two, then a worked example made with the game's own step-by-step help (always the same example for a level), or for geometry each shape upright with its name and what makes it so (drawn and checked by the game's generator). Skills the kid already played don't show it by themselves, so existing players aren't stopped on every island. The 📖 button in the game bar opens it again at any time; looking at it during a problem counts that answer as helped, so it doesn't count as a slow independent answer. Seen topics are kept per kid on the device.
**Instead of:** A video or a separate "learn" section (the kid would have to go looking for it), or showing it again on every visit.

## 2026-12-07-037 Measurement is five skills on one sea, and the placement test does not ask about it
**Status:** Accepted
**Deciders:** both (the user asked for the next phase; Claude chose the shape of it)
**Context:** Track G follows the 3º curriculum with everyday units: G1 the ruler (from 0, then from anywhere, which is where kids slip), G2 choosing the unit, G3 the jug and the balance, G4 changing units (whole, half and a quarter, mixed like 2 m 35 cm, and back), G5 how much more to make the unit. Two games: El Taller (G1–G2) and La Cocina (G3–G5), on one sea, Mar de las Medidas, with five islands. Like money, time and geometry it is new at this age, so the placement test skips it and the sea starts at its first island after the first sea. Millimetres, tonnes and decilitres are left out for now.
**Instead of:** Two seas (one per game), or adding measuring to Mapa del tesoro.

## 2026-12-07-038 Amounts with a unit are chosen, not typed
**Status:** Accepted
**Deciders:** Claude
**Context:** As with money and times, a measuring answer is always tapped from choices that show the unit (7 cm, 1.500 g), even for a kid on the keypad, so the unit is read every time and a "which unit" question works the same way. The wrong choices are the named slips first (the end of the ruler, the wrong number of small units in a big one, a weight left out), then amounts on the same grain as the answer.
**Instead of:** Typing the number and showing the unit next to the box.

## 2026-12-07-039 Amounts are whole numbers in the small unit; the litre is written l
**Status:** Accepted
**Deciders:** Claude
**Context:** Every amount is kept in cm, g or ml, like money in cents, so checking, stars and the report need nothing new; "which unit" answers are unit codes. Spanish schools write the litre as *l* (1 l, 250 ml), so Spanish shows *l* and English *L*. Thousands carry the point as everywhere else (1.000 g). The things to choose a unit for are a short list with the value and the unit a 3º class would use; each unit is compared with something the kid knows, and the help never says the thing's unit until its last step.
**Instead of:** Decimals (1,5 kg), which 3º does not use yet, or a free list of things with several right units.

## 2026-12-08-001 After a round, the kid can review the mistakes, with the help at once
**Status:** Accepted
**Deciders:** both (the user asked for a way to review mistakes; Claude chose the form)
**Context:** When a round of a game, or a homework, ends with problems missed at the first try, the summary offers "Repasar fallos". It replays those problems, at most five, one by one. Each problem shows what the kid answered before and puts the picture up straight away, even when the kid is at the numbers-only level for that skill. A wrong answer brings the usual step-by-step replay. The review is optional. Its answers are logged as `review` attempts, so they count as helped and earn gems like the boss reviews. The offer disappears once the review is done, and a new round starts fresh. Games now pass the problem along with each answer, so the session can keep the round's problems without asking the generators to rebuild them.
**Instead of:** A list of the wrong answers with the right ones next to them (it only shows the result, not how to get there), or replaying every problem of the round.

## 2026-12-08-002 Each skill has the school year where it is usually taught
**Status:** Accepted
**Deciders:** Claude (the user asked to filter by "age level")
**Context:** Each skill gets a course from 1º to 4º of Spanish primary, with ages 6–7 to 9–10, from where the usual LOMLOE textbooks place it. For example, A1–A5 and D1 are 1º, doubles, the number line and the easy tables are 2º, and the hard tables, telling the time to five minutes, money with cents, geometry and changing units are 3º. It is a guide for the parent's homework table and changes nothing for the kid. The map, the unlocks and the stars still follow the prerequisites.
**Instead of:** Ages per skill, or using the school year to unlock islands. Kids with gaps need the earlier years whatever their age.

## 2026-12-08-003 The homework builder chooses skills from a table of the kid's progress
**Status:** Accepted
**Deciders:** both (the user asked for a filterable table; Claude chose the columns and the status rules)
**Context:** The long list of skill names is replaced by a table. Its columns are the skill, the topic, the school year, the stars, the accuracy over the last 20 answers, the last time played, and a status:
- **Le cuesta:** at least 5 answers, and under 70 % right, counting signs, "¡Me cuesta!" pressed, a repeated named slip, or slower than expected for the age.
- **Puede empezar:** never played, and every prerequisite has a star.
- **Aprendiendo:** played, not yet mastered.
- **Dominado:** ⭐3, which shows no warnings.
- **Aún pronto:** never played, and a prerequisite has no star yet.

Every warning is written out, and colour is never the only cue. The parent can filter by kid, text (accents ignored), topic, year and status, and sort by learning order, hardest first, year, lowest accuracy or most recent. On upright tablets and phones each row becomes a card. A game block chooses the skill first, then one of that skill's games. The rules are pure functions in `core/skillTable.ts`, built on the report's numbers.
**Instead of:** Grouping the long list by topic (still no progress shown), or putting the table in the report only.

## 2026-12-08-004 A missed problem turns its progress dot amber; progress is never taken back
**Status:** Accepted
**Deciders:** both (the user asked whether red or amber marks, or a roll back, work better; Claude recommended amber with no roll back)
**Context:** The dots above a game were all green once done, whether the problem went right or not. Now a problem answered right at the first try is a green dot, and one missed at the first try is an amber ring: amber, not red, and a ring, not a full dot, so it reads without colour too. The similar problem a mistake already added to the round shows as a smaller dot right after the amber one, so the kid sees "one more chance", not "start again". Rounds that grow past 10 draw the dots a bit smaller to stay on one line. The rule is a pure function in `core/progressDots.ts`; `useRound` records how each problem went.
**Instead of:** Red marks (red reads as failure and feeds maths anxiety, which matters for a kid with dyscalculia), or rolling the progress back after a mistake (it punishes the moment the kid needs help most, and teaches that guessing slowly is safer than trying). Keeping all dots green, as before, hid useful information from the kid.

## 2026-12-08-005 A finished game goes back to its island, and the map keeps the sea the kid was on
**Status:** Accepted
**Deciders:** both (the user asked; Claude chose how)
**Context:** The end of a round and the ✕ in a game now go back to the island the game belongs to, with its other games and the troll, instead of the map. The summary button says «A la isla». Every game level is on exactly one island (tested). The map remembers the last sea the kid looked at, per kid, for as long as the tab is open (`sessionStorage`). So coming back from an island, the shop, the album or anywhere else shows the same sea instead of jumping to the newest one.
**Instead of:** Putting the sea in the map's URL (every link to the map would need it), or storing it in IndexedDB (a fresh day can start on the newest sea).

## 2026-12-08-006 House and garden things have their own sizes, and the companion has a little house on its island
**Status:** Accepted
**Deciders:** both (the user asked; Claude chose the sizes)
**Context:** Every house and garden item has a `size` next to a chair (bed 1.5, teddy 0.55, picture 0.75, tree 1.7, sunflower 0.6, carousel 1.6…). Garden things are also drawn a little smaller the further back they stand, which gives the island some depth. Sizes come from the scene's width (container units), so they keep their proportions on any screen. A small drawn house (original art) sits on top of the garden island. Tapping it scrolls down to the inside of the house.
**Instead of:** Leaving one size for everything, or letting the kid resize things (one more control to learn, and a bed the size of a teddy again).


## 2026-12-08-007 The family config travels as a signed, encrypted file at a link the parent chooses
**Status:** Accepted
**Deciders:** both
**Context:** Decision record: [decisions/2026-12-08-007-family-config-by-link.md](decisions/2026-12-08-007-family-config-by-link.md). The desktop signs and encrypts one family config; the parent stores it on any https host (Drive, Dropbox, S3, a Gist…); the tablet pairs once by QR code and applies only files signed by the parent's key. Phase 11, ahead of fractions (now Phase 12); design in `docs/FAMILY-SYNC.md`.
**Instead of:** Links per change only, a GitHub token channel, Firebase, Google sign-in on the devices, or the kids' Google accounts.

## 2026-12-08-008 The parent can export each kid's progress as a PDF, a CSV or an encrypted file the desktop opens
**Status:** Accepted
**Deciders:** both (the parent asked for the export; Claude chose the formats)
**Context:** The tablet can't write to the parent's host without a sign-in, so progress comes back by export through the Android share sheet or a download. The PDF is the existing report. The CSV (answers and skills) is for spreadsheets, in plain text with a warning. The `.mlab` progress file is encrypted with the family key and opens on the desktop as a dated, read-only snapshot, so the desktop's report and homework skill table show the kids' real progress. It is separate from the full backup.
**Instead of:** Automatic upload from the tablet (needs a sign-in or a token on the kids' device), or only the full backup.

## 2026-12-08-009 One strict validator for everything imported; homework links from a paired desktop are signed
**Status:** Accepted
**Deciders:** Claude (the parent asked that imported links be proven to come from the parent)
**Context:** Family config, homework links, results links, backups and progress files all go through `src/codec/`: fresh objects from an allow-list, bounded numbers and string lengths, known IDs, no HTML or URLs in text, capped arrays. The current homework-link checks pass unknown fields through and don't cap strings. Once paired, the tablet can refuse unsigned homework links ("Aceptar solo deberes firmados", on by default). The signature, not the host, is what proves a file or link came from the parent.
**Instead of:** Separate checks per importer, or trusting links by where they are hosted.

## 2026-12-08-010 Phase 11 ships in two PRs: the family config first (11a), progress export and signed homework links next (11b)
**Status:** Accepted
**Deciders:** Claude
**Context:** 11a has the strict validator (`src/codec/`), the signing and encryption (`src/family/`), publishing, the link test, pairing by QR code with the fingerprint, checking and applying on the tablet, read-only managed settings, and a Content-Security-Policy. 11b has the PDF/CSV/`.mlab` progress export, signed homework links with «Aceptar solo deberes firmados», and moving backups and progress files onto the codec. Homework and results links already go through the codec in 11a.
**Instead of:** One large PR, harder to review and to test on the two devices.

## 2026-12-08-011 The signing key is non-extractable; the passphrase-locked backup is kept beside it
**Status:** Accepted
**Deciders:** Claude
**Context:** FAMILY-SYNC §3 wanted both a non-extractable private key and a «Guardar copia de las llaves» button at any time, which can't both hold: a non-extractable key can't be exported later. The keys are made extractable just long enough to write the backup (PBKDF2-SHA-256, 600 000 iterations → AES-GCM), then the signing key is imported again as non-extractable. The locked backup text is stored on the author record, so the button downloads that same file again. Reading it still needs the passphrase.
**Instead of:** An extractable key in IndexedDB (dev tools could copy it), or a backup offered only once when the keys are made.

## 2026-12-08-012 Config revisions come from the clock, and the parent sees dates
**Status:** Accepted
**Deciders:** Claude
**Context:** `rev = max(last + 1, minutes since 2026-01-01)`. Keys restored on another computer then always publish above anything published before, without remembering the last number, and the tablet's "older than what I have" check still holds. The numbers mean nothing to a parent, so the screens show "published on 8 Dec, 20:00".
**Instead of:** A counter from 1 (a restored computer starts below the tablet and every file is refused as old), or showing revision numbers.

## 2026-12-08-013 Family keys and the pairing never go into a backup, and a backup can't bring them in
**Status:** Accepted
**Deciders:** Claude
**Context:** `family:*` records are left out of the export, dropped when a backup is read, and skipped on import, which keeps the device's own. A backup shared or left in Downloads then can't leak the family key, and a crafted backup can't plant a fake author key or pairing on the tablet. After restoring, the tablet is paired again.
**Instead of:** Backing them up like any other setting.

## 2026-12-08-014 Google Drive links need an app API key, so they stay off until one is set
**Status:** Accepted
**Deciders:** Claude
**Context:** A Drive share link can't be read by a web app; the Drive API can, with a public API key restricted to the app's origin. The key is read from `VITE_DRIVE_API_KEY` at build time; without it, «Probar enlace» says Drive links aren't supported yet. Dropbox, GitHub Gists, S3-type buckets and the parent's own server work without it.
**Instead of:** A Google sign-in on the devices, or a key committed to the repo.

## 2026-12-08-015 The family config carries each kid's avatar and picture password
**Status:** Accepted (reverses "never picture passwords" in FAMILY-SYNC §5.2)
**Deciders:** both (the parent tried it with a Gist and found avatars and passwords missing on the tablet)
**Context:** The desktop sends the avatar and the picture password's salted hash (the same `SecretHash` the profile stores), or null when the kid has none. The tablet applies them to the mapped profile and removes a password the desktop removed. On the tablet both are read-only, like the other managed settings. The hash travels only inside the encrypted file. With 84 possible picture sets it was never more than a sibling lock (ARCHITECTURE §6), and the file doesn't change that. Files published before this change have neither field, and the tablet then keeps its own. The parent PIN and the birth month and year still never travel.
**Instead of:** Leaving passwords tablet-only (the parent sets them twice and the desktop shows the wrong state), or sending the pictures themselves rather than the hash.

## 2026-12-08-016 Problems are told apart by how they look to the kid, not by how they are drawn
**Status:** Accepted
**Deciders:** Claude (the parent saw "¿Cuántos hay? 5" twice in a row)
**Context:** Problems were deduplicated by `key`, which includes the drawing, so 5 dots and then 5 fingers counted as different problems. The extra problem added after a mistake only had to have a different key, so it was often the same count drawn another way. `core/sameLook.ts` now compares the kind, the answer and the numbers in any order, and ignores drawing-only fields (arrangement, words or digits, division layout). 3 + 5 and 5 + 3 look the same, and so does naming the same shape twice. A round uses every distinct look before repeating one, and never puts the same look twice in a row. The same rule covers the extra problem after a mistake, placement, the boss and hard practice. Homework links keep their seeds, but the same seed can now give slightly different problems than before.
**Instead of:** Comparing answers only (a counting game would then forbid any repeated number, and a choice between two answers would become predictable), or removing the drawing from the key (the attempt log uses it).

## 2026-12-09-001 The progress file needs a linked tablet, and arrives as a read-only snapshot under the computer's profile ids
**Status:** Accepted
**Deciders:** Claude
**Context:** FAMILY-SYNC §11 offered a passphrase for tablets that aren't linked. Only the parents' computer opens the file, and it can only place a kid through the link's kid mapping. So the `.mlab` progress export needs a linked tablet, and an unlinked tablet says so. The tablet files every linked kid under the computer's profile id. The computer keeps one snapshot per kid (`family:snapshot:<id>`, never in backups) and replaces it only with a newer export. While a snapshot exists, the computer's report and the homework builder's skill table read it instead of the computer's own answers, and the report says "Progreso de la tableta del 9 dic". The file is AES-GCM encrypted with the family key, with the header as additional data. The tablet holds no signing key, so the file isn't signed. The computer opens it from a file only, not from a link.
**Instead of:** A passphrase per export (one more secret for something only the computer reads), merging the tablet's answers into the computer's (mixing two devices' histories), or signing with a tablet key (a second key to pair).

## 2026-12-09-002 Homework links from the computer are signed; a linked tablet accepts only signed ones unless the parent turns that off
**Status:** Accepted
**Deciders:** Claude
**Context:** The computer adds `~<ECDSA signature>` to the link code. The signature covers `math-lab:hw:1:<code>`, and the code keeps its checksum, so old links still read. A linked tablet checks the signature against the paired key. «Aceptar solo deberes firmados» is on by default, and the parent can turn it off in Configuración familiar, for example for a teacher's homework. A signed link shows "Firmados por el ordenador de los padres". Tablets that aren't linked take any valid link, as before.
**Instead of:** Always refusing unsigned links (a teacher's link would never work), or signing on every device (a tablet has no signing key).

## 2026-12-09-003 Backups go through the codec in two layers
**Status:** Accepted
**Deciders:** Claude
**Context:** Every backup record is rebuilt as plain JSON data within bounds (depth 8, arrays ≤ 60 000, strings ≤ 20 000, no `__proto__`, `constructor` or `prototype` keys). Profiles (id, nickname, avatar) and every answer are then read strictly, with the same reader the progress file uses. A backup that fails is refused as a whole, with "the file isn't valid".
**Instead of:** A strict reader for every store (a lot of code for records only this app writes), or keeping the old shape-only check.

## 2026-12-09-004 The data export is a zip with two CSV files, written for the parent's spreadsheet
**Status:** Accepted
**Deciders:** Claude
**Context:** `respuestas.csv` (one row per answer, local time) and `habilidades.csv` (the homework skill table), both with a byte-order mark. They use `;` and a decimal comma in Spanish, `,` and a point in English, so Excel and LibreOffice open them straight away. A cell that starts with `= + - @` gets a leading `'`, so a spreadsheet never runs it as a formula. The zip stores the files uncompressed, written by a small pure function (no dependency). On the computer, the CSV uses the tablet's snapshot when there is one.
**Instead of:** Two separate downloads (two share sheets on Android), or always commas (Spanish Excel puts everything in one column).
