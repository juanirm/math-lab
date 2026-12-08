# Math Lab: Gamification and Progress

Status: Draft v0.2 (2026-12-05). Companion to [DESIGN.md](DESIGN.md) and [LEARNING.md](LEARNING.md).

Goal: make it **really engaging**, so the kids *ask* to play, without the tricks that hurt kids who struggle (timers, lives, public rankings, losing what they earned).

## 1. How progress is tracked (and what rewards are based on)

Everything comes from the **attempt log**: one record per answer, stored on the tablet under that kid's profile:

```
skill · problem · answer · correct? · response time · support level (objects/picture/numbers) · hints · "this is hard" pressed?
```

From that log the app works out two separate things:

| | **Effort** → 💎 gems, XP | **Mastery** → ⭐ stars |
|---|---|---|
| Measures | Time and work put in | What the kid can actually do |
| Earned by | Finishing problems (right *or* wrong + watching the replay), sessions, quests, homework | Accuracy → independence → fluency per skill ([LEARNING §5](LEARNING.md)) |
| Spent on | Shop, pet, decorations | Never spent. Stars open new islands. |
| Can it go down? | No | No (old skills get "dusty" and are reviewed, but stars stay) |

Keeping them **separate** is the key design choice: the kid who struggles more still earns plenty of gems for working hard, while stars stay an honest measure of learning. Adaptive difficulty keeps each kid at about **80 % success**, so both kids win most of the time.

## 2. The world

An original world: the **Archipiélago de los Números**. The kid is an explorer with a **companion creature** that hatches from an egg on day one: the kid picks one of three eggs (sea, forest, sky), taps it open, meets one of ten creatures and names it. Tapping it on the map gives a spoken tip or encouragement.

- **Map = skill ladder.** Each track is a chain of islands (Track A: *Isla de los Dedos* → *Bahía de los Amigos del 10* → *Puente del Diez*…). Each island is one or two skills, with 3–4 games and a boss.
- **Islands unlock with stars**, not gems: you can't buy your way past a skill.
- **Fog of war**: islands ahead are hidden until reached, so there is always something to discover.
- **Companion**: it follows the kid, cheers, demonstrates strategies ("¡Mira, yo lo hago así!"), and **grows and evolves** with practice days. It never gets sad, sick or dies.

## 3. Reward loops

### Short (each problem, seconds)
- Satisfying "juice": counters snap into ten-frames with a pop, beads click, blocks stack, the number glows when the strategy completes.
- **Combo meter** for answers in a row: it fills up and pays bonus gems. It **pauses** on a mistake instead of resetting, and there is no timer.
- A wrong answer triggers the **"Let's see it"** replay of the strategy, then a similar problem, with gems for watching and retrying.

### Medium (each session, minutes)
- **Daily quests** (3, small and varied): "10 amigos del 10", "Win one Ten Bridge match", "Polish one dusty island". Completing them all opens a **chest**.
- **Boss battle** at the end of each island: a funny monster made of numbers (*El Trol de las Decenas*). Each correct answer knocks off a piece. On a miss the boss just "retreats to the next island" and comes back later. You can't lose.
- **Level-up** (XP), with a celebration and a new shop item.

### Long (days and weeks)
- **Sticker album** (*álbum de cromos*): collectible creatures and objects by island; the empty spots show what's missing. Rare stickers come from bosses and homework.
- **Weekly target** instead of a daily streak: the play days the parent picked (**weekdays** = 5, or **every day** = 7) show as 5 or 7 slots to fill this week. A missed day leaves a slot empty and breaks nothing; filling the week earns a chest.
- **Companion evolution** at milestones (7, 21, 50 days played).
- **Home base**: a little island the kid decorates with things bought from the shop. The companion's little house stands on top; each thing has its own size (a bed is bigger than a teddy), and garden things further back look smaller (DECISIONS 2026-12-08-006).
- **The companion's house and wardrobe**: gems buy furniture for its house and clothes and accessories for the creature (hats, scarves, glasses…). Cosmetic only; nothing bought changes the maths.

### Family
- **Family goal (cooperative)**: both kids' gems/XP add up toward a shared build (a lighthouse, a ship), so they cheer each other on. **No sibling leaderboard**: comparing a kid with dyscalculia to their sibling backfires. Each kid only competes with their own **personal bests**.
- **Real-world rewards (parent-defined)**: the parent creates rewards in the parent area ("30 min extra de tablet", "Elegir la cena", "Ir al parque") with a gem price. The kid "buys" one, and the parent approves it with the PIN. This connects the game to real life, under the parent's control.

## 4. Free mode: *Explorar*

For tackling what's hard, on the kid's own initiative. Three doors on the home screen:

1. **🗺️ Mapa**: replay any unlocked island or game, at any level up to the highest reached.
2. **💪 Lo que me cuesta** (*What's hard for me*): one tap and the app picks a short session from the kid's weakest skills, the skills they marked "this is hard", and dusty ones, at the right support level. Gems are boosted here, to reward choosing hard things.
3. **🧪 Laboratorio**: a sandbox with no questions and no scores:
   - free manipulatives: ten-frames, bead string (*ábaco de 20/100*), base-ten blocks, number line, arrays, hands;
   - **"¿Cómo se hace?"**: the kid types any calculation (e.g. `38 + 7`, `52 − 8`, `6 × 7`) and the companion **animates the strategy step by step** with the manipulatives and narrates it in Spanish. This is the "I'm stuck on my school homework" button.

A **"¡Me cuesta!"** button on every problem adds that skill to *Lo que me cuesta* and gives a small gem bonus for being honest. Asking for help is rewarded, never penalized.

## 5. Shared tablet

- **Profile picker**: big avatar tiles and the companion waving. Tap your face to come in.
- **Optional picture password** per kid (pick your 3 pictures out of 9), so a sibling doesn't play on your profile by accident. No reading needed.
- Parent area behind a 4-digit PIN.
- Installed as a **PWA** ("Add to home screen"), so the data survives and it opens full-screen like an app.

## 6. Guardrails (what we will NOT do)

| ❌ No | Why |
|---|---|
| Visible timers, countdowns, speed races (except an opt-in "speed" mode for mastered skills) | Anxiety blocks working memory, which is especially bad with dyscalculia |
| Lives, hearts, game over, losing gems or stars | Punishing mistakes teaches avoidance |
| Leaderboards between siblings | Comparison hurts the kid who struggles |
| Daily streaks that reset to 0 | Guilt mechanics; the weekly target replaces them |
| Paid items, ads, external links | It's a family tool |
| Farming easy skills for gems | Gems shrink on mastered skills outside reviews; the boosted rate is on hard skills |
| Endless play | A daily time budget per kid, picked by the parent from **15, 30, 45 or 60 min**. At the limit, the current problem finishes and the companion says goodbye ("¡Gran trabajo hoy! Tu criatura necesita descansar"). With the parent PIN, the goodbye screen offers 15 more minutes (counted from that moment) or no limit for the rest of the day. Time on the goodbye screen is not counted. Homework doesn't count against the budget. |

## 7. Sound, motion, accessibility

- Music and sound effects with separate toggles. Spoken prompts in es-ES (Web Speech API, voices downloaded on the tablet).
- Light **haptics** (Vibration API; the target tablet is Android, where it works).
- Celebrations respect *reduced motion*.
- Colourblind-safe palette: the two colours of 5-groups also differ in shape or pattern.

## 8. Build order

Phase 1 ships the minimum loop: gems, XP/level, stars, combo, companion (basic), map with 3 islands of track A. The album, shop, bosses, family goal and parent rewards come in later phases ([DESIGN §6](DESIGN.md)).
