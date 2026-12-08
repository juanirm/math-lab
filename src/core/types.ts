import type { Figure, GeoQuestion } from './geometry';
import type { Quantity, Unit } from './measure';
import type { Rng } from './rng';

/**
 * Core domain types (ARCHITECTURE §4). core/ is pure TypeScript: no React, no
 * DOM, no Node. tsconfig.core.json and ESLint enforce this.
 */

/** CPA support levels (LEARNING §3), from most to least support. */
export type SupportLevel = 'objects' | 'picture' | 'numbers';
export const SUPPORT_LEVELS: readonly SupportLevel[] = ['objects', 'picture', 'numbers'];

/** Seeds are short strings, e.g. "k7p2x9" (ARCHITECTURE §4.1). */
export type Seed = string;

/** Skill ids follow the ladder in LEARNING §4. */
export type SkillId =
  | 'A1'
  | 'A2'
  | 'A3'
  | 'A4'
  | 'A5'
  | 'A6'
  | 'A7'
  | 'A8'
  | 'A9'
  | 'A10'
  | 'A11'
  | 'B1'
  | 'B2'
  | 'B3'
  | 'B4'
  | 'B5'
  | 'B6'
  | 'B7'
  | 'B8'
  | 'B9'
  | 'C1'
  | 'C2'
  | 'C3'
  | 'C4'
  | 'C5'
  | 'C6'
  | 'C7'
  | 'D1'
  | 'D2'
  | 'D3'
  | 'D4'
  | 'E1'
  | 'E2'
  | 'E3'
  | 'E4'
  | 'F1'
  | 'F2'
  | 'F3'
  | 'F4'
  | 'F5'
  | 'F6'
  | 'G1'
  | 'G2'
  | 'G3'
  | 'G4'
  | 'G5';

/**
 * A place in a number, counted from the units: 0 units, 1 tens
 * (*decenas*), 2 hundreds (*centenas*), 3 thousands (*unidades de millar*).
 */
export type Place = 0 | 1 | 2 | 3;

/** How a column subtraction is done (LEARNING §7): both are right. */
export type SubtractionMethod =
  /** *pedir prestado*: change 1 ten for 10 units in the top number */
  | 'borrow'
  /** *me llevo una* (equal additions): 10 more on top, 1 more below */
  | 'equal';

export type StrategyId =
  | 'subitize'
  | 'five-and'
  | 'bond'
  | 'double'
  | 'half'
  | 'ten-and'
  | 'make-ten'
  | 'back-through-ten'
  /** a − b as the distance from b up to a, through the ten (A11) */
  | 'count-up'
  /** 46 + 27 = 40 + 20 + 6 + 7 */
  | 'split-tens'
  /** 52 − 27 = 52 − 20 − 7 */
  | 'jump-tens'
  /** one step, nothing to bridge (4 + 3) */
  | 'simple'
  /** 347 = 3 hundreds, 4 tens, 7 units (B1, B8) */
  | 'place-value'
  /** jumps of ten: 47 + 30 = 57, 67, 77 (B2, B4) */
  | 'tens-jumps'
  /** where a number goes on the line: between which tens (B3) */
  | 'locate'
  /** round, then fix: 49 + 26 = 50 + 26 − 1 (B7) */
  | 'compensation'
  /** column addition with carrying, *llevadas* (B9) */
  | 'column-add'
  /** column subtraction, borrowing (*pedir prestado*) */
  | 'column-sub-borrow'
  /** column subtraction, equal additions (*me llevo una*) */
  | 'column-sub-equal'
  /** 4 groups of 3: 3, 6, 9, 12 (C1, C2) */
  | 'skip-count'
  /** ×2, ×4, ×8 by doubling; ×6 as double ×3 (C3, C4) */
  | 'times-double'
  /** ×10: n tens (C3) */
  | 'times-ten'
  /** ×5 as half of ×10 (C3) */
  | 'times-five'
  /** ×3 as ×2 + ×1, ×7 as ×5 + ×2 (C4, C5) */
  | 'times-plus'
  /** ×9 as ×10 − ×1 (C5) */
  | 'times-minus'
  /** 7 × 8 = 5 × 8 + 2 × 8 (C6) */
  | 'split-array'
  /** 24 ÷ 6 → 6 × ? = 24 (C7) */
  | 'missing-factor'
  /** coins and notes, biggest first, keeping a running total (D1, D3) */
  | 'count-money'
  /** pay a price exactly, biggest coin or note that still fits first (D2, D3) */
  | 'pay-biggest'
  /** change by counting up from the price: to the next 10 cents, euro, note (D4) */
  | 'change-up'
  /** the short hand gives the hour, the long hand the minutes, by fives (E1–E3) */
  | 'read-clock'
  /** how long, or what time later: to the next o'clock, the hours, the minutes (E4) */
  | 'time-up'
  /** a line: straight, curved or broken pieces, and where it ends (F1) */
  | 'look-line'
  /** two lines: do they meet, and does a paper corner fit (F2) */
  | 'lines-meet'
  /** an angle against the corner of a sheet of paper (F3, F5) */
  | 'paper-corner'
  /** closed and straight, then count the sides (F4) */
  | 'count-sides'
  /** a triangle: its equal sides, or its biggest angle (F5) */
  | 'triangle-check'
  /** a quadrilateral: parallel sides, right angles, equal sides (F6) */
  | 'quad-check'
  /** where the thing starts and ends on the ruler, and the cm between (G1) */
  | 'ruler-count'
  /** a unit against a thing we know: a finger is 1 cm, a big step 1 m (G2) */
  | 'unit-sense'
  /** the nearest number on the jug, then the marks; or the weights, biggest first (G3) */
  | 'read-scale'
  /** 1 m is 100 cm, 1 kg is 1.000 g, 1 L is 1.000 ml; halves and quarters (G4) */
  | 'convert-units'
  /** how much more to fill: up to the next ten, hundred, then the big unit (G5) */
  | 'fill-up';

/** How a quantity is shown when the problem is "how many?". */
export type Arrangement = 'dots' | 'fingers' | 'dice' | 'tenFrame' | 'beads';

/**
 * A problem's prompt, as data. The UI renders it per locale and per support
 * level; it is never stored as text.
 */
export type Expression =
  /** "How many?" */
  | { kind: 'count'; n: number; arrangement: Arrangement }
  /** total = known + ?  (bonds, partners of 10, "16 = 10 + ?") */
  | { kind: 'missing'; total: number; known: number }
  /** a + b or a − b */
  | { kind: 'binary'; op: '+' | '-'; a: number; b: number }
  /** half of n */
  | { kind: 'half'; n: number }
  /**
   * "4 tens and 7 units is?" Counts per place, highest first. A count can be
   * 10 or more ("3 tens and 17 units"): then a trade is needed (B1).
   */
  | { kind: 'build'; counts: { place: Place; count: number }[] }
  /** "In 347, which digit is in the tens?" */
  | { kind: 'digit'; n: number; place: Place }
  /** "23, 33, 43, ?" (counting by tens from any number) */
  | { kind: 'sequence'; terms: number[] }
  /** "Where does 68 go?" on an empty line from min to max (B3) */
  | { kind: 'locate'; n: number; min: number; max: number }
  /** a + b or a − b written in columns (B9) */
  | { kind: 'column'; op: '+' | '-'; a: number; b: number }
  /** "4 groups of 3": how many in all? (C1) */
  | { kind: 'groups'; groups: number; size: number }
  /**
   * a × b. In a table (*la tabla del 7*) `a` is the table: 7 × 1, 7 × 2…
   * As an array: `a` rows of `b` (C2, C6).
   */
  | { kind: 'times'; a: number; b: number }
  /**
   * a ÷ b, exact (C7). `share`: a things into b plates, how many each?
   * `factor`: b × ? = a. `casita`: the Spanish division layout.
   */
  | { kind: 'divide'; a: number; b: number; form: DivideForm }
  /** "How much money is there?" Coins and notes in cents, in the order shown (D1, D3). */
  | { kind: 'money'; items: number[] }
  /** "Pay exactly {price}" with coins and notes (D2, D3). Cents. */
  | { kind: 'pay'; price: number }
  /** "It costs {price}, you pay with {paid}: the change?" (D4). Cents. */
  | { kind: 'change'; price: number; paid: number }
  /**
   * "What time is it?" on a clock with hands (E1–E3). `say`: how the
   * choices are written, in words (*las 3 y cuarto*) or digital (3:15).
   * Times are minutes on a 12-hour clock (core/clock.ts).
   */
  | { kind: 'clock'; time: number; say: 'words' | 'digital' }
  /** "Set the clock to {time}", the time given in words or digital (E1–E3). */
  | { kind: 'setClock'; time: number; from: 'words' | 'digital' }
  /** "How long from {start} to {end}?" in minutes (E4). */
  | { kind: 'duration'; start: number; end: number }
  /** "It is {start}. What time will it be in {minutes} minutes?" (E4) */
  | { kind: 'later'; start: number; minutes: number }
  /**
   * A figure to name or count (Track F, core/geometry.ts). `options` are the
   * names in play (GEO codes) or, for a count, the numbers to choose from.
   * With `find`, the kid picks the figure that is the answer's name; each
   * option has its own figure there, in the same order. `decoy` is the name
   * a turned figure is often given by its look (a tilted square as a rhombus).
   */
  | {
      kind: 'shape';
      ask: GeoQuestion;
      figure: Figure;
      options: number[];
      find?: Figure[];
      decoy?: number;
    }
  /**
   * "How long is it?" A thing on a ruler of `size` cm, from the mark `from`
   * to the mark `to` (G1).
   */
  | { kind: 'ruler'; from: number; to: number; size: number }
  /**
   * "How long is a pencil?" with the same number in each unit of the
   * quantity: 15 cm, 15 m, 15 km. The answer and `options` are unit codes
   * (core/measure.ts). `thing` is a THINGS id (G2).
   */
  | { kind: 'unit'; thing: string; quantity: Quantity; value: number; options: number[] }
  /**
   * "How much water is in the jug?" A jug up to `max` ml with a mark every
   * `step` ml and a number every `label` ml; the water is at `ml` (G3).
   */
  | { kind: 'jug'; ml: number; step: number; label: number; max: number }
  /** "How much does it weigh?" The weights on the scale, in grams, in the order shown (G3). */
  | { kind: 'weights'; items: number[] }
  /**
   * Change units (G4). To the small unit: `big` big units and `small` small
   * ones (2 m 35 cm → cm), or `part` of one big unit (½ kg → g; big 1,
   * small 0). To the big unit: `small` small units, a whole number of big
   * ones (300 cm → m; big 0).
   */
  | {
      kind: 'convert';
      quantity: Quantity;
      to: 'small' | 'big';
      big: number;
      small: number;
      part?: 2 | 4;
    }
  /** "There are {have}. How much more to make {target}?" In the small unit (G5). */
  | { kind: 'fill'; quantity: Quantity; have: number; target: number };

export type DivideForm = 'share' | 'factor' | 'casita';

/**
 * Money is counted in cents everywhere (LEARNING §7: euros and *céntimos*,
 * decimal comma). Coins and notes of the euro, in cents.
 */
export const EURO_PIECES = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000] as const;
/** Notes from 5 € up; the rest are coins. */
export const isNote = (cents: number) => cents >= 500;

/**
 * One step of a strategy. Every step is checkable arithmetic, so tests can
 * prove that the replay a kid watches really adds up (ARCHITECTURE §11).
 */
export type StrategyStep =
  /** "5 and 2 make 7" (structured quantities, teen numbers) */
  | { t: 'group'; parts: number[]; result: number }
  /** "5 splits into 2 and 3" */
  | { t: 'split'; whole: number; parts: [number, number] }
  /** "8 needs 2 to reach 10" / "13 is 3 away from 10" */
  | { t: 'gap'; from: number; to: number; gap: number }
  /** "start with the bigger number: 5 + 8 is 8 + 5" */
  | { t: 'swap'; a: number; b: number }
  | { t: 'add'; a: number; b: number; result: number }
  | { t: 'sub'; a: number; b: number; result: number }
  | { t: 'double'; n: number; result: number }
  | { t: 'half'; n: number; result: number }
  /** "3.405 is 3 thousands, 4 hundreds, 0 tens and 5 units"; digits highest first. */
  | { t: 'place'; n: number; digits: number[] }
  /** "In 347 the tens digit is 4" */
  | { t: 'digit'; n: number; place: Place; digit: number }
  /** "10 units make 1 ten": `place` is where the ten units come from. */
  | { t: 'trade'; place: Place }
  /** "68 is between 60 and 70" */
  | { t: 'between'; n: number; lo: number; hi: number }
  /**
   * Compensation's fix at the end: "we added 1 too many: 76 − 1 = 75"
   * (op '−'), or "we took 1 too many: 32 + 1 = 33" (op '+').
   */
  | { t: 'adjust'; op: '+' | '-'; a: number; b: number; result: number }
  /**
   * One column of a column sum or subtraction, at `place`. `extra` is what
   * came from the column before (the 1 *que me llevaba*): added to the sum,
   * or, in an equal-additions subtraction, added to the bottom digit.
   * `carry` goes to the next column. Addition: value = top + bottom + extra,
   * digit = value mod 10, carry = value div 10. Subtraction: value =
   * top + 10·carry − bottom − extra, with value a single digit.
   */
  | {
      t: 'col';
      op: '+' | '-';
      place: Place;
      top: number;
      bottom: number;
      extra: number;
      value: number;
      digit: number;
      carry: number;
    }
  /**
   * Borrowing: change 1 from `place + 1` into 10 at `place`. The top digit
   * there goes from `top` to `top + 10`, the next one from `nextTop` to
   * `nextTop − 1`.
   */
  | { t: 'borrow'; place: Place; top: number; nextTop: number }
  /** "3, 6, 9, 12": counting by `step`; `terms` are the multiples, from step. */
  | { t: 'skip'; step: number; terms: number[] }
  /** "5 × 7 = 35" (a fact the trick builds on) */
  | { t: 'mul'; a: number; b: number; result: number }
  /** "24 ÷ 6 = 4" */
  | { t: 'div'; a: number; b: number; result: number }
  /** "With 5 € that's 25 €": one coin or note taken, and the running total (cents). */
  | { t: 'take'; value: number; total: number }
  /** "0,10 € + 0,50 € + 1 € make 1,60 €": the jumps of the change, put together. */
  | { t: 'total'; parts: number[]; result: number }
  /** "The short hand is at the 3 (or has passed it): it is 3 something." */
  | { t: 'hour'; hour: number; exact: boolean }
  /** "The long hand is at the 4: 5, 10, 15, 20 minutes." `at` is 0 for the 12. */
  | { t: 'minutes'; at: number; minute: number }
  /** "It is 3:20": the hour and the minutes put together, as a time. */
  | { t: 'clock'; hour: number; minute: number; result: number }
  // Track F: what to look at in a figure. Each one is checked against it.
  /** A straight line: how many ends it has (points where it stops). */
  | { t: 'ends'; ends: 0 | 1 | 2 }
  /** A line made of `pieces` pieces, `curved` of them curved. */
  | { t: 'stroke'; pieces: number; curved: number }
  /** Two lines: would they meet if they went on? */
  | { t: 'meet'; meet: boolean }
  /** The corner of a sheet of paper on an angle: smaller, it fits, bigger, or a straight line. */
  | { t: 'paper'; deg: number; fit: 'smaller' | 'fits' | 'bigger' | 'straight' }
  /** Is the figure closed, and are all its sides straight? */
  | { t: 'closed'; closed: boolean; straight: boolean }
  /** Counting sides, vertices (corners), right angles or pairs of parallel sides. */
  | { t: 'count'; what: 'sides' | 'vertices' | 'right' | 'parallel'; n: number }
  /** The biggest group of equal sides: `n` of its `of` sides are equal. */
  | { t: 'equal'; n: number; of: number }
  /** So it is called… (a GEO code). */
  | { t: 'name'; code: number }
  // Track G: measuring.
  /** "It starts at the 2" / "it ends at the 9" (a ruler), or "the 500 on the jug". */
  | { t: 'mark'; at: number; end: 'start' | 'end' | 'label' }
  /** "Marks of 100 ml: 600, 700": counting marks of `step` up from `from`. */
  | { t: 'ticks'; from: number; step: number; terms: number[] }
  /** "From the 2 to the 9 there are 7 cm" on a ruler. */
  | { t: 'span'; from: number; to: number; length: number }
  /** "1 cm is about the width of a finger" (a unit against something known). */
  | { t: 'unitRef'; unit: Unit }
  /** "A pencil is about 15 cm long." `thing` is a THINGS id. */
  | { t: 'unitPick'; thing: string; value: number; unit: Unit }
  /**
   * "1 m is 100 cm, so 3 m are 300 cm" (`big` 3 in `unit`, `small` 300). With
   * `toBig`, read the other way: 300 cm are 3 m.
   */
  | { t: 'per'; big: number; unit: Unit; small: number; toBig: boolean };

export interface StrategyTrace {
  strategy: StrategyId;
  steps: StrategyStep[];
  /** The value the steps arrive at; always equals the problem's answer. */
  result: number;
}

export interface Problem {
  /** Stable key for dedupe and for the attempt log, e.g. "8+5", "10=7+?". */
  key: string;
  skill: SkillId;
  prompt: Expression;
  answer: number;
  strategy: StrategyTrace;
  /**
   * How many "counts" a kid who counts by ones would need. Counting detection
   * (LEARNING §5) looks for latency that grows with this.
   */
  countingGap: number;
  /**
   * How far from the answer still counts as right (B3: a drop on the line
   * close enough). Missing = exact.
   */
  tolerance?: number;
}

export interface Generator<P> {
  id: SkillId;
  strategies: StrategyId[];
  defaults: P;
  /** Preset difficulty ladder, easiest first (games, placement, explore). */
  levels: P[];
  /** Must satisfy `constraints` for every seed. */
  generate(rng: Rng, params: P): Problem;
  /**
   * The generator's guarantees, as a checker (empty list = all hold). Property
   * tests run it over 1,000 seeds per level (ARCHITECTURE §11).
   */
  constraints(problem: Problem, params: P): string[];
}
