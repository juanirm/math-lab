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
