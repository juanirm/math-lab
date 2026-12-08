# Math Lab: Learning Design

Status: Draft v0.2 (2026-12-05). Companion to [DESIGN.md](DESIGN.md).

## 1. Who we're teaching

- Two kids in **3º de Primaria** (Spain, LOMLOE; ages 8–9) who share a tablet.
- They have **gaps in the foundations**. The clearest sign: they **count on their fingers, or one by one in their heads, when crossing a ten** (8 + 5, 32 − 7, 47 + 6).
- One or both **may have dyscalculia**. The app can't diagnose that. A formal assessment (the school's *orientador/a* or EOEP, or a child neuropsychologist) helps to get classroom adjustments. The parent report in the app (§6) shows concrete evidence to bring to that conversation.

So the app is designed **dyscalculia-first**. Everything that helps a kid with dyscalculia also helps a kid with ordinary gaps; the reverse is not true.

## 2. Why counting by ones gets stuck

Kids who count by ones see a number as a **list** ("one, two, three…"), not as a **quantity made of parts**. Crossing a ten by counting works, but it is slow and uses up working memory, and errors pile up as numbers grow. The aim is to replace counting with **structure**:

> 8 + 5 → "8 needs 2 to make 10" → "5 is 2 and 3" → "10 and 3 is 13"

That chain depends on three skills that must be **automatic**, not counted:
1. **Seeing quantities in groups of 5 and 10** (subitizing with structure)
2. **Partners of 10** (*amigos del 10*): 8 ↔ 2, 7 ↔ 3… known instantly
3. **Splitting small numbers** (5 = 2 + 3) instantly

When those three are solid, bridging through ten stops being counting. The ladder below builds them in that order.

## 3. Teaching principles (from dyscalculia intervention research)

| Principle | What it means in the app |
|---|---|
| **Concrete → pictorial → abstract (CPA)** | Every skill has 3 *support levels*: manipulate objects (drag counters/beads) → see a picture → numbers only. The kid moves up one level at a time; the app drops back down when they struggle. |
| **Structure in 5s and 10s** | Ten-frames and bead strings use two colours in groups of 5 (like the Spanish *ábaco* / rekenrek). There are never 10 loose identical dots to count one by one. |
| **Small steps, overlearning** | Skills are fine-grained (§4). A skill counts as learned only when it is **fluent** (§5), not when the kid gets one right. |
| **Spaced retrieval** | Mastered skills come back in short reviews after 1, 3, 7, 14 and 30 days. |
| **Explicit strategy, modelled** | The strategy is *shown* first (an animation), then done together, then by the kid alone ("I do, we do, you do"). |
| **Low working-memory load** | One problem on screen. Intermediate results stay visible (a bond diagram holds the parts). No multi-step text. |
| **Try first, help after a pause** (*time delay*) | A problem starts with numbers only. At the picture and objects levels the visual model appears by itself after a few seconds (parent setting: at once, 3, 5 or 8 s, or only on request); the kid can also tap "Ver ayuda". Answering before the help is logged as independent and earns a small bonus. This stops kids from counting the empty cells without reading the problem. |
| **No time pressure, no shame** | No visible timers, lives or "wrong!" sounds. A mistake triggers a guided replay. Response time is measured **silently**, only to detect counting (§5). |
| **Error-free starts** | A new skill begins with problems the kid can't get wrong (with full support), to build confidence before it fades. |
| **Fingers are a tool, not a crime** | Early levels show a "hands" model (5 + 5 fingers) that *links* fingers to the ten-frame. Fingers are then phased out by structure, not banned. |
| **Number line magnitude** | Short "where does 47 go?" placement tasks to build the mental number line, which is weak in dyscalculia. |
| **Talk it through** | Every strategy has a short spoken sentence in es-ES ("8 y 2 hacen 10, y 3 más, 13"). Kids hear it and later say it themselves. |

## 4. Skill ladder (the backbone)

Each node is a **skill** with its own generator, games and mastery. The ladder is a dependency graph; the order below is the usual path.

### Track A: Foundations (the main focus at first)
| ID | Skill | Example | Main models |
|---|---|---|---|
| A1 | Subitize 1–5 (dots, fingers, dice) | flash ●●● → 3 | dots, hands |
| A2 | Subitize 6–10 with 5-structure | 5 red + 2 blue → 7 | ten-frame, bead string |
| A3 | Number bonds of 5 | 5 = 4 + ? | bond diagram, hands |
| A4 | **Partners of 10** (*amigos del 10*) | 7 + ? = 10 | ten-frame, bead string |
| A5 | All bonds within 10 | 9 = 6 + ? | bond diagram |
| A6 | Doubles to 10 + 10 and halves | 7 + 7, half of 14 | mirrored ten-frames |
| A7 | 10 + n and teen numbers as "10 and some" | 10 + 6, 16 = 10 + ? | two ten-frames |
| A8 | **Bridge through 10: addition** | 8 + 5 = 8 + 2 + 3 | two ten-frames, bond |
| A9 | **Bridge through 10: subtraction** | 13 − 5 = 13 − 3 − 2 | ten-frames, number line |
| A10 | Near doubles | 7 + 8 = 7 + 7 + 1 | ten-frames |
| A11 | Subtraction as "how far" (count up) | 13 − 8 → 8 → 10 → 13 = 5 | number line |

### Track B: Place value and decades
| ID | Skill | Example |
|---|---|---|
| B1 | Tens and units to 100 (*decenas y unidades*) | 47 = 4 tens + 7 units |
| B2 | Count by 10s from any number | 23, 33, 43… |
| B3 | Number line 0–100 placement and estimation | where is 68? |
| B4 | ± 10 / ± a multiple of 10 | 47 + 30 |
| B5 | **Bridge a decade** (A8/A9 lifted up) | 38 + 5 = 38 + 2 + 3; 42 − 7 = 42 − 2 − 5 |
| B6 | 2-digit ± 2-digit by splitting | 46 + 27 = 40 + 20 + 6 + 7 |
| B7 | Compensation | 49 + 26 = 50 + 25 |
| B8 | Place value to 9.999 (3º curriculum) | 3.405 = 3 *unidades de millar*, 4 *centenas*… |
| B9 | Column addition and subtraction with carrying (*llevadas*), with blocks shown | 365 + 278 |

### Track C: Multiplication and division (3º curriculum)
| ID | Skill | Example |
|---|---|---|
| C1 | Equal groups, skip counting | 4 groups of 3 |
| C2 | Arrays: rows × columns | 3 × 5 grid |
| C3 | ×2, ×10, ×5 (double, tens, half of ×10) | 5 × 7 = 70 ÷ 2 |
| C4 | ×4, ×8 (double-double), ×3, ×6 (×2 + ×1, double ×3) | 6 × 7 = 2 × (3 × 7) |
| C5 | ×9 (×10 − ×1), ×7 (×5 + ×2) | 9 × 6 = 60 − 6 |
| C6 | Splitting arrays (distributive) | 7 × 8 = 5 × 8 + 2 × 8 |
| C7 | Division as a missing factor / sharing | 24 ÷ 6 → 6 × ? = 24 |

### Track D: Money (euros and cents, Phase 7)
Amounts are kept in cents and written the Spanish way, with the decimal comma (2,50 €).
| ID | Skill | Example |
|---|---|---|
| D1 | Count coins and notes, biggest first | 10 € + 2 € + 2 € + 1 € → 10, 12, 14, 15 € |
| D2 | Pay an exact price (the biggest piece that still fits) | 37 € = 20 + 10 + 5 + 2 |
| D3 | Euros and cents: 1 € = 100 *céntimos*; count and pay with cents | 1,60 € = 1 € + 50 + 10 |
| D4 | The change, counting up from the price (A11 with money) | 3,40 € paid with 5 € → 4 € → 5 €: 0,60 + 1 = 1,60 € |

### Track E: Time (reading the clock and how long, Phase 8)
Times are kept as minutes (3:15 is 3 × 60 + 15) on a 12-hour clock, and said the Spanish way: *las 3 y cuarto*, *las 4 menos cuarto*. Digital times are written 3:15.
| ID | Skill | Example |
|---|---|---|
| E1 | O'clock and half past (*en punto*, *y media*) | short hand at 3, long hand at 6: *las 3 y media* |
| E2 | Quarter past and quarter to (*y cuarto*, *menos cuarto*) | 2:45 is *las 3 menos cuarto*: the short hand is almost at 3 |
| E3 | Every five minutes, and the digital clock | long hand at 4: 5, 10, 15, 20 → *las 7 y 20*, 7:20 |
| E4 | How long? Count up to the o'clock, then the hours, then the minutes (A11 with time) | 3:40 → 4:00 → 5:15: 20 min + 1 h 15 min = 1 h 35 min |

### Track F: Geometry (lines, angles and shapes, Phase 9)
What 3º studies in Spain: kinds of line, how two lines sit, kinds of angle, and naming polygons, triangles and quadrilaterals. Every answer is a name chosen from pictures or words; the figure is drawn by the app and checked by measuring it, so the right name never depends on a hand-made list. Shapes come turned and irregular in later levels, so the kid looks at the properties, not the usual picture. Names are the most exact one (a square is called a square, not a rectangle).
| ID | Skill | Example |
|---|---|---|
| F1 | Kinds of line: straight, curved, broken (*poligonal*), mixed; line, ray and segment | a line with one dot and one arrow is a *semirrecta* |
| F2 | Two lines: parallel, secant, perpendicular | stretch them: they never meet → *paralelas*; they meet like the corner of a sheet → *perpendiculares* |
| F3 | Angles: acute, right, obtuse, flat | the corner of a sheet fits exactly → *recto*; the angle is smaller → *agudo* |
| F4 | Polygons: closed with straight sides; named by their sides (triangle to octagon), sides and vertices counted | 6 sides → *hexágono*; a shape with a curved side is not a polygon |
| F5 | Triangles by their sides (equilateral, isosceles, scalene) and by their angles (right, acute, obtuse) | 7 cm, 7 cm, 9 cm → *isósceles* |
| F6 | Quadrilaterals: parallelograms (square, rectangle, rhombus, rhomboid), trapezium and trapezoid; right corners and parallel sides counted | two pairs of parallel sides, all sides equal, no right corner → *rombo* |

The help draws on the figure one step at a time: dots or arrows at the ends, the lines stretched, the corner of a sheet of paper, the sides numbered, equal sides ticked, parallel sides in the same colour, right corners marked. Two slips are named in the report: calling a turned shape by another name (a turned square called a rhombus), and miscounting sides.

### Track G: Measurement (length, weight and capacity, Phase 10)
Amounts are whole numbers in the small unit (cm, g, ml), so answers stay integers, and are written with their unit and the Spanish point for thousands (1.500 g); the litre is written *l*, as in Spanish schools. Choices always carry the unit.
| ID | Skill | Example |
|---|---|---|
| G1 | Measure with a ruler, also when the thing does not start at 0 | a pencil from the 2 to the 9 → 7 cm (not 9) |
| G2 | Choose the unit: cm, m or km; g or kg; ml or l | a pencil is about 15 cm; a bucket holds about 10 l |
| G3 | Read a measuring jug (a mark every 100 or 50 ml) and a balance with weights | 500 on the jug, then two marks: 600, 700 ml; 1 kg + 500 g + 200 g = 1.700 g |
| G4 | Change units: 1 m = 100 cm, 1 kg = 1.000 g, 1 l = 1.000 ml; half and a quarter; and back | 2 m 35 cm = 200 + 35 = 235 cm; ¼ kg = half of 500 = 250 g; 300 cm = 3 m |
| G5 | How much more to fill: count up to the ten, the hundred, then the unit (A11 with units) | 650 ml → 700 → 1.000: 50 + 300 = 350 ml |

The help draws on the picture one step at a time: the start and end of the pencil lit on the ruler, the numbered mark below the water and the marks counted up from it, the weights in a row biggest first with their running total, the big units as blocks with what each is worth, the jumps up to the unit on an open line. For choosing a unit, each unit is set against something the kid knows (a finger, a long step, a quarter of an hour's walk; a paper clip, a bag of rice; a few drops, a carton of milk). Three slips are named in the report: reading the end of the ruler when the thing did not start at 0, changing units with the wrong number (2 kg as 200 g, or 2 m 5 cm as 25 cm), and leaving a weight out.

### Later
Simple fractions (Phase 11), the 24-hour clock.

**Placement test** (*Mapa del tesoro*): a friendly 10–15 minute adaptive check the first time a kid plays. It goes down the ladder until it finds the first non-fluent skill in each track, and opens the map from there. The parent can override it.

## 5. Mastery: correct is not enough

Each attempt records: correct?, **response time**, **support level** used (objects / picture / numbers only), hints used, and whether the kid pressed "this is hard".

A skill has **three stars**:

| ⭐ | Name | Earned when |
|---|---|---|
| 1 | **Accuracy** | ≥ 80 % correct over the last 20 problems, at any support level |
| 2 | **Independence** | ≥ 80 % correct with **numbers only** (no picture) |
| 3 | **Fluency** | Independence **and** median response time under the skill's threshold (e.g. < 3 s for partners of 10) |

**Counting detection**: a correct answer that is much slower than the kid's own fast answers, and slower as the numbers grow (8 + 5 slower than 8 + 2), suggests counting by ones. The app does not tell the kid off. It keeps more practice at the picture level and flags it to the parent: "Lucía gets bridging-through-10 right, but probably by counting". This is exactly the problem described in §1, now measured.

Thresholds are configurable per kid in the parent area. Some kids with dyscalculia will need wider ones.

**Decay**: a skill with 3 stars that isn't reviewed for a while shows a "dusty" icon and comes back in a review. Stars can be regained but are **never visibly taken away**.

## 6. Parent report (what you'll see)

- The skill ladder per kid, coloured by stars, with "counting suspected" flags.
- The trend of the median response time per skill, which shows counting turning into knowing.
- The skills the kid marked as "hard" themselves.
- Time spent per day and per week.
- Export as PDF or JSON (useful for the school or an assessment).

## 7. Spain-specific details

- Locale **es-ES** by default (English available). Decimal **comma**, thousands **point** (`3.405`), euros.
- Vocabulary: *unidades, decenas, centenas, unidades de millar*; *sumar, restar, llevarse*; *tabla del 7*; *amigos del 10*.
- **Column subtraction method**: many Spanish schools teach the *"me llevo una"* method (add 10 to the top digit and 1 to the bottom number; equal additions), others teach borrowing (*pedir prestado*). Their school teaches **both**, so the app teaches both too: each has its own animated block model, and *¿Cómo se hace?* can show a subtraction either way. In practice the kid picks the method per problem (or the parent sets a default), and both count as correct.
- **Division layout**: the Spanish *"casita"* (divisor on the right, quotient under it), not the US layout.
- The 3º LOMLOE content (numbers to 9.999 or beyond, carrying, multiplication tables, intro to division, money) is covered by tracks B and C. The early focus is track A, because everything else rests on it.
