# Math Lab: Architecture

Status: Draft v0.2 (2026-12-05). Companion to [DESIGN.md](DESIGN.md), [LEARNING.md](LEARNING.md) and [GAMIFICATION.md](GAMIFICATION.md). Decisions are logged in [../DECISIONS.md](../DECISIONS.md).

## 1. Constraints that shape everything

| Constraint | Consequence |
|---|---|
| Hosted on **GitHub Pages** (free) | Static files only. No server, no database, no server-side auth. |
| The repo is **public** (a free Pages site needs that) | No kid names, results or personal data in the repo. Content (generators, games) is public, which is fine. |
| Kids use **tablets and laptops** | Responsive, touch-first, works offline once loaded. |
| One parent maintains it | Few dependencies, boring tools, strong typing, tests on the math logic. |

## 2. Tech stack

| Concern | Choice | Why |
|---|---|---|
| Language | **TypeScript** (strict) | The math engine needs correctness; types catch generator and parameter mistakes. |
| UI | **React 18 + Vite** | Mainstream, static build output, fast dev loop, large ecosystem for drag and drop and animation. |
| Routing | **Hash routing** (`/#/play/ten-bridge`) | GitHub Pages has no SPA fallback; hash routes never return 404 on refresh or deep links. |
| Visuals | **SVG components** (React) + **Framer Motion** | Ten-frames, blocks, number lines and arrays are simple shapes. SVG scales sharply, is accessible and easy to animate. No canvas or game engine needed. |
| Drag & drop | **dnd-kit** | Works with touch and keyboard. |
| i18n | **i18next + react-i18next** with ICU plurals | Proven; `es`/`en` JSON dictionaries. |
| State | React state + **Zustand** for app-wide stores (profile, settings) | Small and explicit. |
| Storage | **IndexedDB via `idb-keyval`** (or Dexie if queries grow) | Survives reloads, larger than localStorage. |
| Link encoding | **lz-string** (`compressToEncodedURIComponent`) | Fits assignments and results into URL-safe strings. |
| PWA | **vite-plugin-pwa** | Offline use and "Add to home screen" on tablets. |
| Tests | **Vitest** (engine, codecs) + **Playwright** (a few end-to-end flows) | The engine is pure and gets thorough unit tests; property tests check that answers are always correct. |
| CI/CD | **GitHub Actions** → `actions/deploy-pages` | Each push to `main` runs tests, builds and deploys. |

## 3. High-level structure

```
┌──────────────────────── Browser (static SPA) ────────────────────────┐
│                                                                      │
│  UI layer        Kid app        Parent area        Shared UI kit     │
│                  (map, explore, (builder, results, (buttons, keypad, │
│                   homework)      profiles)          visual models)   │
│                      │               │                               │
│  Feature layer   Games ─────┐   Homework ────┐                       │
│                  (each game │   (builder,    │                       │
│                   = plugin) │    player,     │                       │
│                             │    results)    │                       │
│                             ▼                ▼                       │
│  Core (pure TS)  Problem engine: RNG · generators · strategies ·     │
│  no React        checker · mastery · review · rewards                │
│                             │                                        │
│  Infra           Storage (IndexedDB) · Link codec · i18n · PWA       │
└──────────────────────────────────────────────────────────────────────┘
```

Rule: **`core/` never imports React or the browser.** Generators can be tested in Node, reused by every game, and later by a printable-worksheet generator.

## 4. Core domain model

### 4.1 Random numbers
```ts
type Seed = string;                     // e.g. "k7p2x9"
interface Rng { next(): number; int(min: number, max: number): number; pick<T>(xs: T[]): T; }
function createRng(seed: Seed): Rng;    // mulberry32 / sfc32 seeded from a string hash
```
A block derives its seed as `hash(assignment.seed + block.id)`, so editing one block doesn't change the problems in the others.

### 4.2 Problems and generators
```ts
interface Problem {
  id: string;                    // stable within an assignment: `${blockId}:${index}`
  skill: SkillId;                // e.g. "add.within20.bridge10"
  prompt: Expression;            // structured, e.g. { op: "+", a: 8, b: 5 }; rendered per locale
  answer: number | number[];     // canonical answer(s)
  strategy?: StrategyTrace;      // steps for hints, replays and strategy mode
  visual?: VisualSpec;           // which model to draw: tenFrame | beadString | hands | bond | blocks | numberLine | array
}

type SupportLevel = "objects" | "picture" | "numbers";   // CPA levels, see LEARNING §3

interface StrategyTrace {
  strategy: StrategyId;          // "make-ten" | "compensation" | ...
  steps: StrategyStep[];         // e.g. [{ split: 5, into: [2, 3] }, { make: 10 }, { add: 3, result: 13 }]
}

interface Generator<P> {
  id: SkillId;
  strategies: StrategyId[];
  paramsSchema: ParamSchema<P>;  // drives the builder form + validation
  defaults: P;
  levels: P[];                   // preset difficulty ladder (used by games, placement & explore)
  generate(rng: Rng, params: P): Problem;
}
```
- Generators sit in a **registry** (`core/generators/index.ts`). The homework builder, the games, placement and free mode all read from it.
- Each generator guarantees its **constraints** (e.g. "crosses ten", "no regrouping", "result ≤ 100"), using rejection sampling with a capped number of retries.
- No repeated problem within a block (dedupe on prompt).
- `StrategyTrace` is data, not text. The UI turns it into animations (visual replay) and into localized sentences through i18n templates.

### 4.3 Checking answers
`check(problem, response) → { correct, partial?, misconception? }`. Strategy mode checks each step. Simple misconception detectors (e.g. an answer off by exactly 10 means a regrouping slip) feed the parent report.

### 4.4 Attempt log (the source of truth)
```ts
interface Attempt {
  id: string; profileId: string; at: string;       // ISO timestamp
  skill: SkillId; problemKey: string;               // e.g. "8+5"
  source: "adventure" | "explore" | "homework" | "placement" | "review";
  response: unknown; correct: boolean;
  latencyMs: number;                                // first input → submit, measured silently
  support: SupportLevel; peeked: boolean;           // tapped to reveal the picture in "numbers" mode
  hints: number; flaggedHard: boolean;              // "¡Me cuesta!" pressed
}
```
Everything else (stars, counting flags, review schedule, gems) is **derived** from attempts or from events triggered by them. This keeps the rules changeable without migrating the stored progress.

### 4.5 Mastery and counting detection
For each kid × skill, over a sliding window of the last N attempts ([LEARNING §5](LEARNING.md)):
- ⭐1 accuracy, ⭐2 independence (accuracy at `numbers` without peeking), ⭐3 fluency (independence + median latency < the skill's threshold × the kid's multiplier).
- **Counting signal**: within a skill, a regression of latency against the "size of the counting gap" (e.g. how far past ten the answer goes). A positive slope plus high latency relative to the kid's own baseline on easy facts means counting is suspected. Simple statistics, no ML.
- **Support adaptation**: two misses in a row → one support level down; 5 fast correct answers in a row → one level up.
- **Spaced review**: on reaching ⭐3, the skill is scheduled at +1, 3, 7, 14, 30 days. A miss in a review shortens the interval.
- The **skill graph** (prerequisites) decides map unlocks and the order of the placement test.

### 4.6 Gamification engine
A pure `core/rewards` module that reacts to domain events (`AttemptRecorded`, `SessionEnded`, `StarEarned`, `HomeworkCompleted`, `QuestCompleted`…) and outputs **reward events** (`GemsAwarded`, `XpAwarded`, `StickerUnlocked`, `ChestOpened`, `CompanionEvolved`).
- Every rule (gem amounts, boosts on hard skills, diminishing returns on mastered skills, quest definitions, the sticker table) is **data in config files**, tunable without code changes.
- Gems and XP are an append-only **ledger** (`RewardEntry[]`), and the balance is the sum. Inventory (stickers, shop items, decorations) and companion state live in the profile.
- Chests are seeded too (`hash(profileId + chestId)`), so they can't be re-rolled by reloading.
- The UI layer adds the "juice" (animations, sounds, haptics) by listening to reward events.

## 5. Homework without a backend

### 5.1 Assignment format
```ts
interface Assignment {
  v: 1;                          // schema version
  id: string;                    // short random id
  title: string;
  message?: string;
  for?: string;                  // kid nickname (optional)
  due?: string;                  // ISO date
  seed: Seed;
  blocks: Block[];
}
interface Block {
  id: string;
  kind: "exercise" | "game";
  skill?: SkillId; params?: unknown; count?: number;     // exercise
  game?: GameId; level?: number; rounds?: number;        // game
  mode: "practice" | "strategy";
  support: "adaptive" | SupportLevel;
  hints: boolean;
}
```
It holds only **settings and a seed**, never the problems, so it stays tiny.

### 5.2 Delivering it
**On the shared tablet (the main case):** the parent builds it in the parent area and picks "Assign to …". It is stored straight into that kid's profile. No link is needed.

**By link (from the parent's phone or laptop):**
1. The parent builds the assignment in the parent area.
2. The app serializes it: `JSON → lz-string → base64url`, giving the link `https://<user>.github.io/math-lab/#/hw/<code>`.
3. The parent shares the link (copy, Web Share API, or **QR code** shown on screen for the tablet's camera).
Opening the link imports the assignment into the active kid profile. Opening it again is idempotent (keyed by `id`).

### 5.3 Results back to the parent
1. When the kid finishes, a **results summary** is built (per block: correct/total, time, missed problems by index, hints used, mastery deltas).
2. It is encoded the same way into a results link `#/results/<code>` and offered as "Send to Mom/Dad" (Web Share, so it can go through WhatsApp, iMessage or email) or as a QR code.
3. Opening the link on the parent's device saves it into the parent dashboard.

Problems are regenerated from `seed + settings`, so the results only need the kid's *answers*, not the problems. A whole homework fits easily in one link.

*Integrity:* a tech-savvy kid could fake a results link. That is acceptable for family use. A checksum can make casual tampering obvious; it is not security. Homework links made on a paired desktop are **signed** from Phase 11, and the tablet can refuse unsigned ones ([FAMILY-SYNC §10](FAMILY-SYNC.md)).

### 5.4 Pre-made assignments (optional)
Ready-made assignment sets can live as JSON in `public/assignments/*.json` (in git), for reusable curricula like "Week 1: Make Ten". They contain no personal data.

## 6. Data and privacy
- **All personal data stays on the device** in IndexedDB: profiles, progress, assignments, results.
- **Stores**: `profiles` (avatar, picture-password hash, thresholds, companion, inventory), `settings` (parent PIN hash, default subtraction method, per-profile `dailyMinutes: 15|30|45|60` and `playDays: "weekdays"|"everyday"`), `assignments`, `attempts` (§4.4), `rewards` (ledger), `quests`, `parentRewards` (real-world rewards and redemption requests), `results` (from links), `cache` (derived mastery, rebuildable from attempts).
- **Profiles are isolated**: every query is scoped by `profileId`. Picture passwords and the parent PIN keep kids out of each other's profiles; they are not security against an adult.
- Every record has a schema version and migrations run at startup.
- **Backup**: export/import everything as one JSON file from the parent area. Browser storage can be wiped (Safari evicts after ~7 days of no use for non-installed sites; installing as a PWA avoids that), so the export matters. Call `navigator.storage.persist()`.
- No analytics, no third-party requests at runtime (fonts bundled locally). The one exception, from Phase 11: the family config is fetched from the https host **the parent chose** ([FAMILY-SYNC §8](FAMILY-SYNC.md)).
- **Progress export** per kid (PDF, CSV, encrypted `.mlab`) from Phase 11 ([FAMILY-SYNC §11](FAMILY-SYNC.md)).

## 7. Internationalization
- **es-ES is the default locale**; `en` is optional per profile.
- `src/i18n/{es,en}/*.json`, one namespace per area (`common`, `games`, `homework`, `strategies`, `parent`, `world`).
- Locale-specific *algorithms* (column subtraction method, division layout) are pluggable renderers chosen by settings, not by language. A Spanish-speaking kid could use a borrowing school, and the reverse.
- Strategy explanations are **templates over StrategyTrace steps**, e.g. `"make-ten.split": "Separa {{b}} en {{x}} y {{y}}"` / `"Split {{b}} into {{x}} and {{y}}"`.
- Numbers go through `Intl.NumberFormat(locale)`. Spoken numbers use `speechSynthesis` with `lang` set.
- A CI check fails the build when one language is missing keys that the other has.

## 8. Family config by link (Phase 11), and future cloud sync
**Phase 11** adds a one-way, no-sign-in channel: the parent's desktop publishes a signed and encrypted family config to any https host, and paired devices read it. Full design: [FAMILY-SYNC.md](FAMILY-SYNC.md).

If two-way sync is ever needed (automatic results, progress backup off the tablet), add an **optional** sync adapter behind a `SyncProvider` interface:
- **Supabase** (free tier: Postgres + auth + row-level security) or **Firebase** (Firestore free tier).
- The parent signs in, and kids' devices are paired with a code. Assignments are pushed and results pulled automatically.
- The site itself stays on GitHub Pages; only data goes to the backend. It is off by default.

The storage layer is designed with this in mind (records have ids and `updatedAt`), but nothing is built until it is needed.

## 9. Source layout
```
math-lab/
├─ docs/                     DESIGN.md, ARCHITECTURE.md
├─ DECISIONS.md              decision log
├─ public/
│  └─ assignments/           optional pre-made curricula (JSON)
├─ src/
│  ├─ core/                  pure TS, no React
│  │  ├─ rng.ts
│  │  ├─ types.ts
│  │  ├─ generators/         add/, sub/, mul/, div/, bonds/ ... + index.ts registry
│  │  ├─ strategies/         trace builders per strategy
│  │  ├─ check.ts
│  │  ├─ skills.ts           skill graph (prerequisites, thresholds)
│  │  ├─ mastery.ts          stars, counting detection, support adaptation
│  │  ├─ review.ts           spaced-review scheduler
│  │  ├─ placement.ts        adaptive placement test
│  │  └─ rewards/            event → reward rules, quests, chests (rules in JSON)
│  ├─ codec/                 one strict validator for everything imported (links, backups, family config, progress)
│  ├─ family/                pairing, keys, sign/verify, encrypt/decrypt, link normalizer and fetcher (FAMILY-SYNC)
│  ├─ storage/               IndexedDB repos + migrations + export/import
│  ├─ i18n/                  setup + es/ en/
│  ├─ ui/                    design tokens, Button, Keypad, Card...
│  ├─ visuals/               Hands, Dots, TenFrame, BeadString, BondDiagram, BaseTenBlocks, NumberLine, ArrayGrid
│  ├─ juice/                 celebration animations, sound, haptics (listen to reward events)
│  ├─ games/                 one folder per game, each exports a GameModule
│  ├─ features/
│  │  ├─ profiles/           picker, picture password
│  │  ├─ adventure/          world map, islands, bosses
│  │  ├─ explore/            Lo que me cuesta, Laboratorio, ¿Cómo se hace?
│  │  ├─ placement/          Mapa del tesoro
│  │  ├─ homework/           player (kid) + builder (parent)
│  │  ├─ companion/          creature, growth, dialogue
│  │  ├─ collection/         album, shop, home base
│  │  └─ parent/             dashboard, progress report, rewards, settings
│  ├─ app/                   routes, layout, stores
│  └─ main.tsx
├─ tests/e2e/                Playwright
└─ .github/workflows/deploy.yml
```

### 9.1 Game plugin contract
```ts
interface GameModule {
  id: GameId;
  title: I18nKey;
  strategies: StrategyId[];
  levels: GameLevel[];                          // each level maps to generator params
  Component: React.FC<GameProps>;
}
interface GameProps {
  level: number;
  rng: Rng;                                     // seeded, so homework game rounds are reproducible
  rounds?: number;
  hints: boolean;
  support: SupportLevel;                        // chosen by mastery adaptation or homework
  onAttempt(a: AttemptInput): void;             // every answer goes to the attempt log (§4.4)
  onRoundEnd(r: RoundResult): void;             // feeds homework results and rewards
  onExit(): void;
}
```
Games are **lazy-loaded** (`React.lazy`), which keeps the first load small. A new game means a new folder plus one registry entry.

## 10. Deployment
- The `vite.config.ts` `base` is `/math-lab/` (the repo name), or `/` with a custom domain.
- The `deploy.yml` workflow runs on push to `main`: `npm ci → typecheck → lint → vitest → build → upload-pages-artifact → deploy-pages`.
- The repo's Pages source is set to "GitHub Actions".
- PR builds run the tests only.

## 11. Quality
- **Engine tests**: for each generator, run 1,000 seeds and assert that the constraints hold, the answer is correct, the trace is consistent (the steps really add up to the answer), and there are no duplicates.
- **Codec tests**: round-trip, link length budget (< 2,000 chars for a 10-block assignment), and rejection of bad or old versions with a friendly error.
- **E2E**: build homework → open link → complete → results link → parent sees results.
- **Accessibility**: axe check in E2E, plus manual tablet testing.

## 12. Risks
| Risk | Mitigation |
|---|---|
| Browser storage wiped, progress lost | PWA install, `storage.persist()`, export reminder in the parent area |
| Link sharing is clunky | QR codes, Web Share; the family config by link (§8, Phase 11) |
| A forged or tampered family config | Signed by the parent's desktop key and checked before anything is parsed; strict validator; all-or-nothing apply (FAMILY-SYNC §9–10) |
| The pairing QR code leaks (it carries the family key) | Shown only on screen, never saved; new keys and a new pairing if in doubt; the emoji fingerprint check at pairing |
| The desktop's signing key is lost | Passphrase-protected key backup; otherwise new keys and a new pairing, while the tablet keeps its last good config |
| Drag and drop on small phones | Tap-to-place fallback for every drag interaction |
| Scope creep (too many games) | Phase 1 ships 2 games on the crossing-tens problem; others follow real use (DESIGN §6) |
| Copyright (Tang) | Original names, art and rules; teaching ideas only (DESIGN §4.3) |
| Counting detection gives false flags (a distracted kid, a slow tablet) | Use medians and slopes rather than single answers; flags are hints for the parent, never shown to the kid; thresholds per kid |
| Kids farm easy skills for gems | Diminishing returns on mastered skills; boosted gems for hard and flagged skills (GAMIFICATION §6) |
| Art workload (companion, islands, stickers) | Start with a simple consistent SVG style plus emoji placeholders; art packs are data, swappable later |
