# Math Lab: Product Design

Status: Draft v0.2 (2026-12-05). Nothing is built yet.

Related: [LEARNING.md](LEARNING.md) (dyscalculia-first pedagogy, skill ladder, mastery) · [GAMIFICATION.md](GAMIFICATION.md) (rewards, world, free mode) · [ARCHITECTURE.md](ARCHITECTURE.md) · [../DECISIONS.md](../DECISIONS.md)

## 1. Goal

A free, browser-based math app for two kids in **3º de Primaria (Spain)** who are filling gaps in the foundations, and one or both may have **dyscalculia**. The parent can:

1. let the kids play **visual games** that replace counting on fingers with real number sense (especially **crossing tens**),
2. give them **homework** made of randomized exercises and see how they did,
3. watch **progress** that shows whether they *know* something or are still *counting* it.

The kids should find it **really fun**: heavily gamified, but without timers, lives or comparisons ([GAMIFICATION §6](GAMIFICATION.md)).

The teaching follows the visual-strategy approach (number bonds, making ten, decomposition; the ideas Greg Tang's material popularizes) together with dyscalculia intervention practice. All games are original (§4.3).

## 2. Users

| User | Who | Needs |
|---|---|---|
| **Kids** (×2) | 3º Primaria, ages 8–9, Spanish. They count on fingers when crossing tens. | Fun, success most of the time, no pressure, visual supports that fade, being able to pick what to practise. |
| **Parent** | You. | Assign homework, see real progress (knowing vs counting), set real-world rewards, adjust support. |

**Device**: one shared tablet with a profile per kid ([GAMIFICATION §5](GAMIFICATION.md)), installed as a PWA. The parent can also use their own phone or laptop for the parent area and to receive results links.

## 3. Features

### 3.1 First run: placement (*Mapa del tesoro*)
A short adaptive check per kid that finds where each track's ladder stops being fluent and opens the map from there ([LEARNING §4](LEARNING.md)).

### 3.2 Adventure (main path)
The world map, where the islands are the skills of the ladder. Each island has 3–4 games and a boss. Islands unlock with stars (mastery). Every session also mixes in spaced reviews of earlier skills.

At the end of a round (and of homework), when something went wrong, the summary offers **Repasar fallos**: the problems missed at the first try, up to five, each with the kid's earlier answer and the picture from the start; a wrong answer shows the step-by-step replay. It is optional and pays gems like a review.

The first time a kid meets a topic (a skill), a short explanation, *¿Cómo va esto?*, comes before the game: the idea in a sentence or two, then a worked example with the game's own help, step by step (geometry instead shows each shape with its name and what makes it so). The 📖 button in the game bar opens it again at any time.

### 3.3 Free mode: *Explorar*
The kid tackles what's hard on their own ([GAMIFICATION §4](GAMIFICATION.md)):
- **Mapa**: replay anything unlocked.
- **Lo que me cuesta**: one tap for a session built from their weak, dusty and self-flagged skills, with boosted gems.
- **Laboratorio**: a manipulatives sandbox plus **"¿Cómo se hace?"**: type any calculation and watch the strategy animated and narrated.
- A **"¡Me cuesta!"** button on every problem.

### 3.4 Homework (*Deberes*)
- **The parent builds an assignment** from *blocks*: a skill and its settings, a count, a mode, a support level and hints, or a game session at a level.
  - **Choosing the skill**: a table of every skill instead of a long list: topic, usual school year in Spain (1º–4º), the kid's stars, accuracy and last time, and a status: *Le cuesta* (at least 5 answers and under 70 % right, counting on fingers, "¡Me cuesta!", a repeated slip, or slower than usual for the age), *Puede empezar*, *Aprendiendo*, *Dominado* (⭐3), *Aún pronto* (a prerequisite has no star yet). Filters by kid, text, topic, year and status; sorts by learning order, hardest first, year, accuracy or recency. A game block chooses the skill, then one of its games.
  - Modes: `practice` (answer only), `strategy` (fill in the steps, later: the replay after a mistake already shows the steps), `game`.
  - **Support level**: `adaptive` (default, follows the kid's current level), or fixed at `objects` / `picture` / `numbers`.
- **Randomized but reproducible**: the assignment stores settings and a seed, never the problems. "Shuffle" picks a new seed. Each kid gets different numbers.
- Optional: title, due date, a message, and a reward (extra gems). Every finished homework also gives a rare homework sticker for the album (Phase 4).
- **Handing it out**: on the shared tablet, "Assign to …" stores it directly in the kid's profile. A link or QR code also works (ARCHITECTURE §5).
- **The kid does it**: it shows as a quest on the home screen, with a progress bar, pause/resume and replays on mistakes.
- **Results**: they appear in the parent area on the tablet straight away. A results link sends them to the parent's phone.

### 3.5 Parent area
Behind a PIN. Profiles (avatar, picture password, fluency thresholds, **daily time: 15/30/45/60 min**, **play days: weekdays or every day**), homework builder and results, **progress report** ([LEARNING §6](LEARNING.md)), real-world rewards, school's subtraction method, export/import and PDF report. From Phase 12: **family config** (set things up on the desktop, the tablet picks them up by link) and **progress export** per kid (PDF, CSV, encrypted file) ([FAMILY-SYNC.md](FAMILY-SYNC.md)).

### 3.6 Language
- **Spanish (es-ES) by default**, English as an option per profile. Vocabulary, decimal comma and division layout follow Spain ([LEARNING §7](LEARNING.md)).
- Spoken prompts and strategy narration in es-ES.

## 4. Learning content

### 4.1 Skill ladder
Full detail in [LEARNING §4](LEARNING.md). In short:
- **Track A, Foundations** (first focus): subitizing with 5-structure → bonds of 5 → **partners of 10** → bonds within 10 → doubles → teen numbers → **bridge through 10** (+ and −) → near doubles → subtraction as distance.
- **Track B, Place value**: tens and units → decades → number line → **bridge a decade** (38 + 5) → 2-digit splitting → compensation → numbers to 9.999 → column algorithms with carrying (*llevadas*).
- **Track C, Multiplication and division**: groups → arrays → tables by strategy (×2, ×10, ×5, ×4, ×8, ×3, ×6, ×9, ×7) → splitting arrays → division as a missing factor.
- **Track D, Money**: count coins and notes biggest first → pay exactly → euros and cents → the change by counting up.
- **Track E, Time**: o'clock and half past → quarter past and quarter to → every five minutes and the digital clock → how long, counting up to the o'clock.
- **Track F, Geometry**: kinds of line (straight, curved, broken, mixed; line, ray, segment) → parallel, secant and perpendicular → acute, right, obtuse and flat angles → polygons by their sides → triangles by sides and by angles → quadrilaterals (square, rectangle, rhombus, rhomboid, trapezium, trapezoid).

### 4.2 Visual models (shared by all games)
Hands (5 + 5) · dot patterns · **ten-frames** (5-structured, two colours) · **bead string / rekenrek** (groups of 5 in alternating colours) · bond diagram · base-ten blocks · number line (open and scaled) · arrays.

Each model supports the three CPA levels: **objects** (drag), **picture** (look), **hidden** (tap to peek; peeking is logged).

### 4.3 Games (original designs)

| Game | Skills | Mechanic |
|---|---|---|
| **Flash de Puntos** | A1, A2 | Dots or a ten-frame flash for about 1 s, then the kid taps the number. Trains "seeing" instead of counting. |
| **Amigos del 10** | A3, A4, A5 | A number floats in; the kid catches its partner to complete the frame. The combo meter fills. |
| **Separa y Junta** | A3, A5 | A bond builder: drag counters into two bins and find every way to split a number. |
| **Puente del Diez** | A8, A9, B5 | Two ten-frames: drag counters to fill the first ten, and the bridge animates 8 + 5 into 10 + 3. Later it uses decades (38 + 5). |
| **Gemelos** | A6, A10 | Mirrored frames: find the double hidden in a near double (7 + 8 = 7 + 7 + 1). |
| **Saltos de Rana** | A11, B2–B5, B7 | A frog crosses an open number line in few, friendly jumps (to the next ten, then on). |
| **¿Dónde Cae?** | B3 | Drop a number on an empty 0–100 line; a closer drop earns more gems. Builds the mental number line. |
| **Tienda de Bloques** | B1, B6, B8, B9 | Base-ten blocks: build numbers, trade 10 units for a ten, and carry (*llevadas*) visually in column sums. |
| **Huerto de Filas** | C1, C2, C6 | Baskets of equal groups, then arrays of plants counted row by row; big arrays are cut into two easy ones (7 × 8 = 5 × 8 + 2 × 8). |
| **Tablas con Truco** | C3–C5 | Each table taught with its trick from one already known, shown as coloured columns in an array (×9 = ×10 minus one column); stickers come per island (DECISIONS 2026-12-07-014). |
| **El Reparto** | C7 | Deal a pile onto plates, then find the missing factor (6 × ? = 24), then write it in the Spanish *casita*. Exact divisions only. |
| **El Mercadillo** | D1–D3 | A market stall: count what is in the purse, biggest first; pay prices exactly by tapping coins and notes onto the tray; then the same with cents. |
| **La Vuelta** | D4 | Mind the till: give the change, counting up from the price to the money paid (3,40 € → 4 € → 5 €) on an open line. |
| **La Torre del Reloj** | E1–E3 | A clock tower with a sleepy clock: read the time on it (choose how it is said), or turn its knob to set it. The short hand moves with the long one, like a real clock. |
| **¿Cuánto Falta?** | E4 | Plans for the day on an open time line: how long from 4:40 to 6:15, counting up to 5:00, then the hours, then the minutes; or what time it will be after a while. |
| **El Lápiz Mágico** | F1–F3 | A pencil draws lines and angles: say what kind of line it is, how two lines sit (the help stretches them until they meet or not), and what kind of angle (the help puts the corner of a sheet of paper on it). Later levels turn the drawing, and "find" levels ask the kid to tap the right picture. |
| **La Ciudad de las Formas** | F4–F6 | A town of shapes: is it a polygon, how many sides and corners, what triangle (equal sides marked, then lengths in cm, then the angles) and what quadrilateral (parallel sides coloured, equal sides marked, right corners shown). Shapes come turned, so a turned square is still a square. |
| **El Taller** | G1–G2 | A workshop: measure pencils on a school ruler, first from 0, then from anywhere on it (the help lights where it starts and ends and brackets the centimetres between); and choose the unit that fits a thing (15 cm, 15 m or 15 km?), comparing each unit with something known: a finger is about 1 cm, a long step 1 m. |
| **La Cocina** | G3–G5 | A kitchen: read a measuring jug (the nearest number, then the marks) and a balance (weights biggest first, with a running total); change metres, kilos and litres into cm, g and ml, halves and quarters too, and back; and work out how much more fills the bottle or the bag, counting up like the change. |
| **Boss: Trol de los Números** | any | Mixed review at the end of an island. You can't lose. |

v1 builds the five most needed for crossing tens: **Flash de Puntos, Amigos del 10, Separa y Junta, Puente del Diez, Saltos de Rana**.

Tang Math: we use the general teaching ideas (number bonds, making ten, decomposition), which are common in elementary math. We don't reuse their game names (*Kakooma*, *NUMTANGA*…), rules, art, text or puzzle sets. Links to his public YouTube material can go in a "For parents" page.

## 5. Experience principles
1. **Structure over counting**: quantities always appear in 5s and 10s.
2. **Visual first, then fade**: objects → picture → numbers, adapting per kid.
3. **Mistakes teach**: a wrong answer leads to a replay and a similar problem. No lives, no red X. The progress dot of a missed problem turns into an amber ring and the similar problem shows as a small extra dot; progress is never taken back (DECISIONS 2026-12-08-004).
4. **About 80 % success**: adaptive difficulty keeps them winning.
5. **Short sessions**: 10–20 minutes, with a gentle nudge at the parent-set limit.
6. **Touch first**: targets ≥ 56 px for 8-year-olds, tap-to-place alternative to dragging.
7. **Low reading load**: icons, the companion and spoken prompts.
8. **Private**: no accounts, no tracking, no ads; data stays on the tablet.
9. **Accessible**: colourblind-safe with shape cues, reduced motion, sound toggles.

## 6. Phases

| Phase | Includes |
|---|---|
| **0: Skeleton** | Repo, Pages deploy, PWA, i18n (es-ES default), routing, profile picker, parent PIN, design tokens |
| **1: Foundations loop** | Engine (seeded RNG, generators for track A), visual models (ten-frame, bead string, hands, bond, number line), attempt log, mastery stars and counting detection, **Amigos del 10** + **Puente del Diez**, basic gems, XP, companion, map with 3 islands |
| **2: Placement and free mode** | *Mapa del tesoro*, *Lo que me cuesta*, *Laboratorio* with *¿Cómo se hace?* (addition and subtraction), Flash de Puntos, Separa y Junta, Saltos de Rana |
| **3: Homework and parent** | Builder, assign on device, links/QR, results, progress report, real-world rewards |
| **4: More gamification** | Quests, chests, sticker album, shop and home base, the companion's house and wardrobe (bought with gems), bosses, weekly target, family goal |
| **5: Track B** | Place value games, Tienda de Bloques, column algorithms (both subtraction methods), ¿Dónde Cae? |
| **6: Track C** | Multiplication and division games, *casita* division |
| **7: Track D** | Money: euros and cents, paying exactly, the change (El Mercadillo, La Vuelta) |
| **8: Track E** | Time: reading and setting the clock to five minutes, and how long things take (La Torre del Reloj, ¿Cuánto Falta?) |
| **9: Track F** | Geometry: kinds of line, parallel and perpendicular lines, angles, polygons, triangles and quadrilaterals (El Lápiz Mágico, La Ciudad de las Formas) |
| **10: Track G** | Measurement: length, weight and capacity, with everyday units (cm, m and km, g and kg, ml and l): the ruler, choosing the unit, the jug and the balance, changing units, how much more (El Taller, La Cocina) |
| **11: Family config and progress export** | The desktop's parent area publishes one signed, encrypted family config to any host the parent picks (Drive, Dropbox, S3, a Gist…); the tablet pairs once by QR code and picks up changes on its own. Progress export per kid: PDF, CSV and an encrypted file the desktop can open. One strict validator for everything imported ([FAMILY-SYNC.md](FAMILY-SYNC.md)). Built in two parts: **11a** the family config, **11b** the progress export and signed homework links (both done) |
| **12: Track H** | Simple fractions: halves, thirds and quarters, of a shape and of a quantity |
| **13: Worksheets** | Printable worksheets from the homework builder |
| **Later** | The 24-hour clock, optional two-way cloud sync (ARCHITECTURE §8) |

Phase 1 already gives the kids something real to play with on the exact problem (crossing tens), so feedback from actual use shapes everything after.

## 7. Settled questions (2026-12-05)
- **Column subtraction**: the school teaches both methods, so the app teaches both (LEARNING §7).
- **Tablet**: Android. Target Chrome on Android: PWA install, Vibration API, Google es-ES TTS voices. Test layouts at common Android tablet sizes (800×1280 and 1200×1920 in both orientations).
- **Phone** (added 2026-12-06): it must also be playable on a phone such as a Pixel 9 (about 412×923 CSS px). Below 600 px wide the layout compacts and the map runs top to bottom (DECISIONS 2026-12-06-001).
- **Time limits**: the parent picks a daily time per kid from 15, 30, 45 or 60 minutes, and the play days: weekdays or every day (GAMIFICATION §3, §6).
- Kids' nicknames and avatars are set up on the tablet. They never go in the repo.
