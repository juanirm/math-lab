import { clockTime, hourOf, isClockTime, minuteMark, minuteOf, timeStops } from '../clock';
import { isGeoCode } from '../geometry';
import {
  fillStops,
  PAIR,
  thingOf,
  unitCode,
  UNITS_OF,
  WEIGHTS,
  type Quantity,
  type Unit,
} from '../measure';
import {
  EURO_PIECES,
  type Place,
  type StrategyStep,
  type StrategyTrace,
  type SubtractionMethod,
} from '../types';

/**
 * Trace builders (ARCHITECTURE §4.2): the strategy each generator teaches,
 * as data. The UI turns them into replays and spoken sentences.
 */

/** 7 → "5 and 2" (5-structured quantities). */
export function fiveAnd(n: number): StrategyTrace {
  if (n <= 5)
    return { strategy: 'subitize', steps: [{ t: 'group', parts: [n], result: n }], result: n };
  return {
    strategy: 'five-and',
    steps: [{ t: 'group', parts: [5, n - 5], result: n }],
    result: n,
  };
}

/** total = known + ?  → "total splits into known and answer". */
export function bond(total: number, known: number): StrategyTrace {
  const answer = total - known;
  return {
    strategy: 'bond',
    steps: [{ t: 'split', whole: total, parts: [known, answer] }],
    result: answer,
  };
}

export function double(n: number): StrategyTrace {
  return { strategy: 'double', steps: [{ t: 'double', n, result: 2 * n }], result: 2 * n };
}

export function half(n: number): StrategyTrace {
  return { strategy: 'half', steps: [{ t: 'half', n, result: n / 2 }], result: n / 2 };
}

/** 10 + 6 = 16, or 16 = 10 + 6. */
export function tenAnd(ones: number): StrategyTrace {
  return {
    strategy: 'ten-and',
    steps: [{ t: 'group', parts: [10, ones], result: 10 + ones }],
    result: 10 + ones,
  };
}

/** The next ten above n (8 → 10, 38 → 40). */
const nextTen = (n: number) => Math.floor(n / 10) * 10 + 10;
/** The ten at or below n (13 → 10, 42 → 40). */
const tenBelow = (n: number) => Math.floor(n / 10) * 10;

/**
 * Bridge through ten, addition (LEARNING §2), for the next ten above the
 * bigger number: 8 + 5 → 8 needs 2 → 5 is 2 and 3 → 10 + 3 = 13; and the
 * same idea one decade up (B5): 38 + 7 → 38 needs 2 → 40 + 5 = 45.
 * With the smaller number first (5 + 8) the trace swaps first.
 */
export function makeTen(a: number, b: number): StrategyTrace {
  const steps: StrategyStep[] = [];
  let big = a;
  let small = b;
  if (b > a) {
    steps.push({ t: 'swap', a, b });
    big = b;
    small = a;
  }
  const ten = nextTen(big);
  const gap = ten - big;
  const rest = small - gap;
  steps.push(
    { t: 'gap', from: big, to: ten, gap },
    { t: 'split', whole: small, parts: [gap, rest] },
    { t: 'add', a: big, b: gap, result: ten },
    { t: 'add', a: ten, b: rest, result: ten + rest },
  );
  return { strategy: 'make-ten', steps, result: a + b };
}

/**
 * Bridge through ten, subtraction: 13 − 5 → 13 is 3 above 10 → 5 is 3 and 2
 * → 13 − 3 = 10 → 10 − 2 = 8. Also one decade up: 42 − 7 → 42 − 2 − 5.
 */
export function backThroughTen(a: number, b: number): StrategyTrace {
  const ten = tenBelow(a);
  const gap = a - ten;
  const rest = b - gap;
  return {
    strategy: 'back-through-ten',
    steps: [
      { t: 'gap', from: a, to: ten, gap },
      { t: 'split', whole: b, parts: [gap, rest] },
      { t: 'sub', a, b: gap, result: ten },
      { t: 'sub', a: ten, b: rest, result: ten - rest },
    ],
    result: a - b,
  };
}

/**
 * Subtraction as distance (A11): 13 − 8 → from 8 to 10 is 2 → from 10 to 13
 * is 3 → 2 + 3 = 5. The frog in Saltos de Rana jumps exactly these.
 */
export function countUp(a: number, b: number): StrategyTrace {
  const ten = nextTen(b) <= a ? nextTen(b) : a;
  const first = ten - b;
  const second = a - ten;
  return {
    strategy: 'count-up',
    steps: [
      { t: 'gap', from: b, to: ten, gap: first },
      { t: 'gap', from: ten, to: a, gap: second },
      { t: 'add', a: first, b: second, result: a - b },
    ],
    result: a - b,
  };
}

/** 46 + 27 → 40 + 20 = 60 → 6 + 7 = 13 → 60 + 13 = 73 (B6). */
export function splitTens(a: number, b: number): StrategyTrace {
  const ta = tenBelow(a);
  const tb = tenBelow(b);
  const oa = a - ta;
  const ob = b - tb;
  return {
    strategy: 'split-tens',
    steps: [
      { t: 'split', whole: a, parts: [ta, oa] },
      { t: 'split', whole: b, parts: [tb, ob] },
      { t: 'add', a: ta, b: tb, result: ta + tb },
      { t: 'add', a: oa, b: ob, result: oa + ob },
      { t: 'add', a: ta + tb, b: oa + ob, result: a + b },
    ],
    result: a + b,
  };
}

/** 52 − 27 → take the tens: 52 − 20 = 32 → then the ones, through the ten if needed. */
export function jumpTens(a: number, b: number): StrategyTrace {
  const tb = tenBelow(b);
  const ob = b - tb;
  const mid = a - tb;
  const steps: StrategyStep[] = [
    { t: 'split', whole: b, parts: [tb, ob] },
    { t: 'sub', a, b: tb, result: mid },
  ];
  if (ob > 0 && mid % 10 < ob && mid >= 10) steps.push(...backThroughTen(mid, ob).steps);
  else if (ob > 0) steps.push({ t: 'sub', a: mid, b: ob, result: mid - ob });
  return { strategy: 'jump-tens', steps, result: a - b };
}

export function simple(a: number, op: '+' | '-', b: number): StrategyTrace {
  const result = op === '+' ? a + b : a - b;
  return {
    strategy: 'simple',
    steps: [op === '+' ? { t: 'add', a, b, result } : { t: 'sub', a, b, result }],
    result,
  };
}

/**
 * "¿Cómo se hace?" (DESIGN §3.3): the strategy for any a ± b the kid types,
 * up to 99 ± 99. Null when it can't explain it (negative results, too big).
 */
export function explain(a: number, op: '+' | '-', b: number): StrategyTrace | null {
  const ok = (n: number) => Number.isInteger(n) && n >= 0 && n <= 99;
  if (!ok(a) || !ok(b)) return null;
  if (op === '+') {
    const big = Math.max(a, b);
    const small = Math.min(a, b);
    if (a + b <= 99 && b % 10 === 0 && b >= 10 && b <= 50 && a % 10 !== 0)
      return tensJumps(a, '+', b);
    if (small >= 10) return splitTens(a, b);
    if (small > 0 && big % 10 !== 0 && (big % 10) + small > 10) return makeTen(a, b);
    return simple(a, '+', b);
  }
  if (b > a) return null;
  if (b % 10 === 0 && b >= 10 && b <= 50 && a % 10 !== 0) return tensJumps(a, '-', b);
  if (b >= 10) return jumpTens(a, b);
  if (a >= 10 && b > a % 10 && a % 10 !== 0) return backThroughTen(a, b);
  return simple(a, '-', b);
}

// ---------- Track B: place value, tens, columns ----------

/** The digits of n, highest place first, padded to `places` (347, 4 → [0, 3, 4, 7]). */
export function digitsOf(n: number, places = String(n).length): number[] {
  return String(n).padStart(places, '0').split('').map(Number);
}

/** The digit of n at a place (347, 1 → 4). */
export const digitAt = (n: number, place: number) => Math.floor(n / 10 ** place) % 10;

/** 347 → "3 hundreds, 4 tens and 7 units" (B1, B8). */
export function placeValue(n: number, places?: number): StrategyTrace {
  return {
    strategy: 'place-value',
    steps: [{ t: 'place', n, digits: digitsOf(n, places) }],
    result: n,
  };
}

/** "In 347, which digit is in the tens?" → 347 is 3 h, 4 t, 7 u → 4. */
export function digitOf(n: number, place: Place, places?: number): StrategyTrace {
  const digit = digitAt(n, place);
  return {
    strategy: 'place-value',
    steps: [
      { t: 'place', n, digits: digitsOf(n, places) },
      { t: 'digit', n, place, digit },
    ],
    result: digit,
  };
}

/**
 * "3 tens and 17 units": 17 is 10 and 7 → 10 units make 1 ten → 4 tens and
 * 7 units, 47. Counts highest place first; only the units may be 10 or more.
 */
export function buildNumber(counts: { place: Place; count: number }[]): StrategyTrace {
  const n = counts.reduce((s, c) => s + c.count * 10 ** c.place, 0);
  const places = Math.max(...counts.map((c) => c.place)) + 1;
  const units = counts.find((c) => c.place === 0)?.count ?? 0;
  const steps: StrategyStep[] = [];
  if (units >= 10) {
    steps.push({ t: 'split', whole: units, parts: [10, units - 10] }, { t: 'trade', place: 0 });
  }
  steps.push({ t: 'place', n, digits: digitsOf(n, places) });
  return { strategy: 'place-value', steps, result: n };
}

/**
 * Jumps of ten (B2, B4): 47 + 30 → 57 → 67 → 77, one +10 each. Only the
 * tens change; the units stay.
 */
export function tensJumps(a: number, op: '+' | '-', b: number): StrategyTrace {
  const steps: StrategyStep[] = [];
  let at = a;
  for (let k = 0; k < b / 10; k++) {
    const next = op === '+' ? at + 10 : at - 10;
    steps.push(
      op === '+'
        ? { t: 'add', a: at, b: 10, result: next }
        : { t: 'sub', a: at, b: 10, result: next },
    );
    at = next;
  }
  return { strategy: 'tens-jumps', steps, result: at };
}

/** "23, 33, 43, ?": the step between terms is 10, so one more jump. */
export function nextInSequence(terms: number[]): StrategyTrace {
  const [x, y] = terms as [number, number];
  const last = terms.at(-1)!;
  const up = y > x;
  return {
    strategy: 'tens-jumps',
    steps: [
      { t: 'gap', from: x, to: y, gap: Math.abs(y - x) },
      up
        ? { t: 'add', a: last, b: y - x, result: last + (y - x) }
        : { t: 'sub', a: last, b: x - y, result: last - (x - y) },
    ],
    result: last + (y - x),
  };
}

/**
 * Where does 68 go on 0–100? Between 50 and 100 (right half), then between
 * 60 and 70 (B3). A round ten needs only the first step.
 */
export function locate(n: number, min: number, max: number): StrategyTrace {
  const mid = (min + max) / 2;
  const steps: StrategyStep[] = [
    n < mid ? { t: 'between', n, lo: min, hi: mid } : { t: 'between', n, lo: mid, hi: max },
  ];
  const ten = Math.floor(n / 10) * 10;
  if (n % 10 !== 0) steps.push({ t: 'between', n, lo: ten, hi: ten + 10 });
  return { strategy: 'locate', steps, result: n };
}

/**
 * Compensation (B7). Addition: 49 + 26 → 49 needs 1 to make 50 → 50 + 26 =
 * 76 → we added 1 too many: 76 − 1 = 75. Subtraction: 52 − 19 → 19 needs 1
 * to make 20 → 52 − 20 = 32 → we took 1 too many: 32 + 1 = 33. The number
 * rounded is the one closest above a ten (for − always the one taken away).
 */
export function compensation(a: number, op: '+' | '-', b: number): StrategyTrace {
  const up = (n: number) => Math.ceil(n / 10) * 10;
  if (op === '+') {
    const roundA = up(a) - a <= up(b) - b;
    const t = roundA ? a : b;
    const other = roundA ? b : a;
    const r = up(t);
    const d = r - t;
    return {
      strategy: 'compensation',
      steps: [
        { t: 'gap', from: t, to: r, gap: d },
        { t: 'add', a: r, b: other, result: r + other },
        { t: 'adjust', op: '-', a: r + other, b: d, result: a + b },
      ],
      result: a + b,
    };
  }
  const r = up(b);
  const d = r - b;
  return {
    strategy: 'compensation',
    steps: [
      { t: 'gap', from: b, to: r, gap: d },
      { t: 'sub', a, b: r, result: a - r },
      { t: 'adjust', op: '+', a: a - r, b: d, result: a - b },
    ],
    result: a - b,
  };
}

const placesOf = (...ns: number[]) => Math.max(...ns.map((n) => String(n).length));

/** The final step of a column trace: the result read as a number. */
const resultStep = (n: number): StrategyStep => ({ t: 'place', n, digits: digitsOf(n) });

/** 365 + 278 in columns, units first, carrying (*llevadas*) (B9). */
export function columnAdd(a: number, b: number): StrategyTrace {
  const steps: StrategyStep[] = [];
  let carry = 0;
  const places = placesOf(a, b);
  for (let p = 0; p < places || carry > 0; p++) {
    const top = digitAt(a, p);
    const bottom = digitAt(b, p);
    const value = top + bottom + carry;
    const digit = value % 10;
    const out = (value - digit) / 10;
    steps.push({
      t: 'col',
      op: '+',
      place: p as Place,
      top,
      bottom,
      extra: carry,
      value,
      digit,
      carry: out,
    });
    carry = out;
  }
  steps.push(resultStep(a + b));
  return { strategy: 'column-add', steps, result: a + b };
}

/**
 * Column subtraction, either way (LEARNING §7). Borrowing: when the top
 * digit is too small, change 1 from the next place into 10 (through zeros
 * if needed: 403 − 128). Equal additions (*me llevo una*): put 10 more on
 * top, then 1 more on the next bottom digit.
 */
export function columnSub(a: number, b: number, method: SubtractionMethod): StrategyTrace {
  const steps: StrategyStep[] = [];
  const places = placesOf(a, b);
  if (method === 'borrow') {
    const tops = Array.from({ length: places + 1 }, (_, p) => digitAt(a, p));
    const borrowAt = (p: number) => {
      if (tops[p + 1] === 0) borrowAt(p + 1);
      steps.push({ t: 'borrow', place: p as Place, top: tops[p]!, nextTop: tops[p + 1]! });
      tops[p] = tops[p]! + 10;
      tops[p + 1] = tops[p + 1]! - 1;
    };
    for (let p = 0; p < places; p++) {
      const bottom = digitAt(b, p);
      if (tops[p]! < bottom) borrowAt(p);
      const top = tops[p]!;
      steps.push({
        t: 'col',
        op: '-',
        place: p as Place,
        top,
        bottom,
        extra: 0,
        value: top - bottom,
        digit: top - bottom,
        carry: 0,
      });
    }
  } else {
    let carry = 0;
    for (let p = 0; p < places; p++) {
      const top = digitAt(a, p);
      const bottom = digitAt(b, p);
      const out = top < bottom + carry ? 1 : 0;
      const value = top + 10 * out - bottom - carry;
      steps.push({
        t: 'col',
        op: '-',
        place: p as Place,
        top,
        bottom,
        extra: carry,
        value,
        digit: value,
        carry: out,
      });
      carry = out;
    }
  }
  steps.push(resultStep(a - b));
  return {
    strategy: method === 'borrow' ? 'column-sub-borrow' : 'column-sub-equal',
    steps,
    result: a - b,
  };
}

/**
 * "¿Cómo se hace?" in columns: any a ± b up to 9.999 (null for a negative
 * result or numbers out of range).
 */
export function explainColumns(
  a: number,
  op: '+' | '-',
  b: number,
  method: SubtractionMethod,
): StrategyTrace | null {
  const ok = (n: number) => Number.isInteger(n) && n >= 0 && n <= 9999;
  if (!ok(a) || !ok(b)) return null;
  if (op === '+') return ok(a + b) ? columnAdd(a, b) : null;
  return b > a ? null : columnSub(a, b, method);
}

// ---------- Track C: multiplication and division ----------

/** 4 groups of 3 (or 4 rows of 3): 3, 6, 9, 12 (C1, C2). */
export function skipCount(groups: number, size: number): StrategyTrace {
  const terms = Array.from({ length: groups }, (_, i) => size * (i + 1));
  return {
    strategy: 'skip-count',
    steps: [{ t: 'skip', step: size, terms }],
    result: groups * size,
  };
}

const mul = (a: number, b: number): StrategyStep => ({ t: 'mul', a, b, result: a * b });

/**
 * One fact of a table, by its trick (LEARNING §4, C3–C5): `table` × `n`.
 * ×2 double · ×10 tens · ×5 half of ×10 · ×4 and ×8 double again · ×3 as
 * ×2 + ×1 · ×6 as double ×3 · ×9 as ×10 − ×1 · ×7 as ×5 + ×2. Other tables
 * (×1) say the fact.
 */
export function tableFact(table: number, n: number): StrategyTrace {
  const result = table * n;
  const doubles = (times: number, from = n): StrategyStep[] =>
    Array.from({ length: times }, (_, i) => ({
      t: 'double' as const,
      n: from * 2 ** i,
      result: from * 2 ** (i + 1),
    }));
  switch (table) {
    case 2:
      return { strategy: 'times-double', steps: doubles(1), result };
    case 4:
      return { strategy: 'times-double', steps: doubles(2), result };
    case 8:
      return { strategy: 'times-double', steps: doubles(3), result };
    case 10:
      return { strategy: 'times-ten', steps: [mul(10, n)], result };
    case 5:
      return {
        strategy: 'times-five',
        steps: [mul(10, n), { t: 'half', n: 10 * n, result }],
        result,
      };
    case 3:
      return {
        strategy: 'times-plus',
        steps: [...doubles(1), { t: 'add', a: 2 * n, b: n, result }],
        result,
      };
    case 6:
      return {
        strategy: 'times-double',
        steps: [
          ...doubles(1),
          { t: 'add', a: 2 * n, b: n, result: 3 * n },
          { t: 'double', n: 3 * n, result },
        ],
        result,
      };
    case 9:
      return {
        strategy: 'times-minus',
        steps: [mul(10, n), { t: 'sub', a: 10 * n, b: n, result }],
        result,
      };
    case 7:
      return {
        strategy: 'times-plus',
        steps: [mul(5, n), mul(2, n), { t: 'add', a: 5 * n, b: 2 * n, result }],
        result,
      };
    default:
      return { strategy: 'simple', steps: [mul(table, n)], result };
  }
}

/**
 * Splitting an array (C6): `rows` rows of `cols`, cut after 5 rows:
 * 7 × 8 = 5 × 8 + 2 × 8. Arrays of 5 rows or fewer are cut after 2.
 */
export function splitArray(rows: number, cols: number): StrategyTrace {
  const first = rows > 5 ? 5 : 2;
  const rest = rows - first;
  return {
    strategy: 'split-array',
    steps: [
      { t: 'split', whole: rows, parts: [first, rest] },
      mul(first, cols),
      mul(rest, cols),
      { t: 'add', a: first * cols, b: rest * cols, result: rows * cols },
    ],
    result: rows * cols,
  };
}

/** a ÷ b as a missing factor (C7): 6 × 4 = 24, so 24 ÷ 6 = 4. */
export function missingFactor(a: number, b: number): StrategyTrace {
  const q = a / b;
  return {
    strategy: 'missing-factor',
    steps: [mul(b, q), { t: 'div', a, b, result: q }],
    result: q,
  };
}

/**
 * "¿Cómo se hace?" for × and ÷ (tables to 10 × 10): the trick of the
 * friendlier table, or the missing factor. Null outside the tables or for a
 * division that isn't exact.
 */
export function explainTimes(a: number, op: '×' | '÷', b: number): StrategyTrace | null {
  const ok = (n: number) => Number.isInteger(n) && n >= 0;
  if (!ok(a) || !ok(b)) return null;
  if (op === '÷') {
    if (b < 1 || b > 10 || a % b !== 0 || a / b > 10) return null;
    return missingFactor(a, b);
  }
  if (a > 10 || b > 10) return null;
  if (a === 0 || b === 0) return { strategy: 'simple', steps: [mul(a, b)], result: 0 };
  // The table whose trick is shortest goes first: 10, 2, 5, 4, 3, 9, 6, 8, 7.
  const ease = [10, 2, 5, 4, 3, 9, 6, 8, 7, 1];
  const rank = (t: number) => ease.indexOf(t);
  return rank(a) <= rank(b) ? tableFact(a, b) : tableFact(b, a);
}

/**
 * Counting money (D1, D3): biggest first, keeping a running total. Coins of
 * the same kind come together, so 2 € + 2 € + 2 € is read as 2, 4, 6.
 */
export function countMoney(items: readonly number[]): StrategyTrace {
  const sorted = [...items].sort((x, y) => y - x);
  let total = 0;
  const steps: StrategyStep[] = sorted.map((value) => {
    total += value;
    return { t: 'take', value, total };
  });
  return { strategy: 'count-money', steps, result: total };
}

/**
 * Paying exactly (D2, D3): the biggest coin or note that still fits, again
 * and again. With the euro's 1-2-5 pieces this is also the fewest pieces.
 */
export function payBiggest(price: number, pieces: readonly number[]): StrategyTrace {
  const desc = [...pieces].sort((x, y) => y - x);
  const steps: StrategyStep[] = [];
  let total = 0;
  while (total < price) {
    const value = desc.find((v) => total + v <= price);
    if (value === undefined) break;
    total += value;
    steps.push({ t: 'take', value, total });
  }
  return { strategy: 'pay-biggest', steps, result: total };
}

/** The friendly stops on the way up from a price to the money paid (cents). */
export function changeStops(price: number, paid: number): number[] {
  const stops = [price];
  const up = (unit: number) => {
    const last = stops.at(-1)!;
    const next = Math.ceil(last / unit) * unit;
    if (next > last && next < paid) stops.push(next);
  };
  [10, 100, 500, 1000].forEach(up);
  stops.push(paid);
  return stops;
}

/**
 * The change (D4), counting up like a shopkeeper (subtraction as distance,
 * A11): 3,40 € → 3,50 € → 4 € → 5 €, so the change is 0,10 + 0,50 + 1 =
 * 1,60 €. Cents.
 */
export function changeUp(price: number, paid: number): StrategyTrace {
  const stops = changeStops(price, paid);
  const gaps: StrategyStep[] = stops.slice(1).map((to, i) => ({
    t: 'gap',
    from: stops[i]!,
    to,
    gap: to - stops[i]!,
  }));
  const parts = gaps.map((g) => (g.t === 'gap' ? g.gap : 0));
  const result = paid - price;
  const steps = parts.length > 1 ? [...gaps, { t: 'total' as const, parts, result }] : gaps;
  return { strategy: 'change-up', steps, result };
}

/**
 * Reading a clock (E1–E3): the short hand gives the hour (it has passed the
 * number when the minutes are not zero), the long hand the minutes, counted
 * by fives from the 12. Times are minutes (core/clock.ts).
 */
export function readClock(time: number): StrategyTrace {
  const hour = hourOf(time);
  const minute = minuteOf(time);
  return {
    strategy: 'read-clock',
    steps: [
      { t: 'hour', hour, exact: minute === 0 },
      { t: 'minutes', at: minuteMark(minute), minute },
      { t: 'clock', hour, minute, result: time },
    ],
    result: time,
  };
}

/**
 * How long from `start` to `end` (E4), counting up like the change: to the
 * next o'clock, then the whole hours, then the minutes. 4:40 → 5:00 → 6:00 →
 * 6:15 is 20 min + 1 h + 15 min = 1 h 35 min.
 */
export function timeUp(start: number, end: number): StrategyTrace {
  const stops = timeStops(start, end);
  const gaps: StrategyStep[] = stops
    .slice(1)
    .map((to, i) => ({ t: 'gap', from: stops[i]!, to, gap: to - stops[i]! }));
  const parts = gaps.map((g) => (g.t === 'gap' ? g.gap : 0));
  const result = end - start;
  const steps = parts.length > 1 ? [...gaps, { t: 'total' as const, parts, result }] : gaps;
  return { strategy: 'time-up', steps, result };
}

/**
 * What time it will be `minutes` later (E4): the same jumps up from the start,
 * then the time they reach. It is 4:40; in 35 minutes: 4:40 → 5:00 → 5:15.
 */
export function timeLater(start: number, minutes: number): StrategyTrace {
  const end = start + minutes;
  const { steps } = timeUp(start, end);
  const gaps = steps.filter((s) => s.t === 'gap');
  return {
    strategy: 'time-up',
    steps: [...gaps, { t: 'add', a: start, b: minutes, result: end }],
    result: end,
  };
}

/**
 * Measuring with a ruler (G1): where the thing starts, where it ends, and
 * the centimetres between (subtraction as distance, A11). A thing that does
 * not start at 0 is the point of the later levels.
 */
export function rulerCount(from: number, to: number): StrategyTrace {
  return {
    strategy: 'ruler-count',
    steps: [
      { t: 'mark', at: from, end: 'start' },
      { t: 'mark', at: to, end: 'end' },
      { t: 'span', from, to, length: to - from },
    ],
    result: to - from,
  };
}

/**
 * Choosing the unit (G2): each unit of the quantity against something the
 * kid knows (a finger is about 1 cm, a big step 1 m), then the thing.
 * The result is the unit's code.
 */
export function unitSense(thingId: string): StrategyTrace {
  const thing = thingOf(thingId)!;
  const refs: StrategyStep[] = UNITS_OF[thing.quantity].map((unit) => ({ t: 'unitRef', unit }));
  return {
    strategy: 'unit-sense',
    steps: [...refs, { t: 'unitPick', thing: thing.id, value: thing.value, unit: thing.unit }],
    result: unitCode(thing.unit),
  };
}

/**
 * Reading a jug (G3): the nearest number below the water, then the marks
 * up to it. 700 ml with a number every 500 and a mark every 100: 500, then
 * 600, 700.
 */
export function readJug(ml: number, step: number, label: number): StrategyTrace {
  const base = Math.floor(ml / label) * label;
  const steps: StrategyStep[] = [];
  if (base > 0) steps.push({ t: 'mark', at: base, end: 'label' });
  if (ml > base) {
    const terms = Array.from({ length: (ml - base) / step }, (_, k) => base + step * (k + 1));
    steps.push({ t: 'ticks', from: base, step, terms });
  }
  return { strategy: 'read-scale', steps, result: ml };
}

/** Weighing (G3): the weights on the scale, biggest first, with a running total (grams). */
export function countWeights(items: readonly number[]): StrategyTrace {
  const { steps, result } = countMoney(items);
  return { strategy: 'read-scale', steps, result };
}

/**
 * Changing units (G4). To the small unit: the big units first (1 m is
 * 100 cm, so 2 m are 200 cm), then the small ones added (200 + 35 = 235);
 * a half is half of 1.000 g, a quarter half of that. To the big unit:
 * 300 cm are 3 m.
 */
export function convertUnits(
  quantity: Quantity,
  to: 'small' | 'big',
  big: number,
  small: number,
  part?: 2 | 4,
): StrategyTrace {
  const { big: unit, factor } = PAIR[quantity];
  if (to === 'big') {
    const n = small / factor;
    return {
      strategy: 'convert-units',
      steps: [{ t: 'per', big: n, unit, small, toBig: true }],
      result: n,
    };
  }
  if (part) {
    const steps: StrategyStep[] = [{ t: 'half', n: factor, result: factor / 2 }];
    if (part === 4) steps.push({ t: 'half', n: factor / 2, result: factor / 4 });
    return { strategy: 'convert-units', steps, result: factor / part };
  }
  const whole = big * factor;
  const steps: StrategyStep[] = [{ t: 'per', big, unit, small: whole, toBig: false }];
  if (small > 0) steps.push({ t: 'add', a: whole, b: small, result: whole + small });
  return { strategy: 'convert-units', steps, result: whole + small };
}

/**
 * How much more to fill (G5), counting up like the change: 650 ml → 700 →
 * 1.000, so 50 + 300 = 350 ml.
 */
export function fillUp(have: number, target: number, quantity: Quantity): StrategyTrace {
  const stops = fillStops(have, target, quantity);
  const gaps: StrategyStep[] = stops
    .slice(1)
    .map((to, i) => ({ t: 'gap', from: stops[i]!, to, gap: to - stops[i]! }));
  const parts = gaps.map((g) => (g.t === 'gap' ? g.gap : 0));
  const result = target - have;
  const steps = parts.length > 1 ? [...gaps, { t: 'total' as const, parts, result }] : gaps;
  return { strategy: 'fill-up', steps, result };
}

/** How many small units in one big one (m, kg, L); 0 for the others. */
const factorOf = (unit: Unit) => Object.values(PAIR).find((p) => p.big === unit)?.factor ?? 0;

/** The value a step produces (what the next step builds on). */
export function stepOutput(step: StrategyStep): number | null {
  switch (step.t) {
    case 'group':
    case 'add':
    case 'sub':
    case 'double':
    case 'half':
    case 'adjust':
      return step.result;
    case 'place':
    case 'between':
      return step.n;
    case 'digit':
      return step.digit;
    case 'col':
      return step.digit;
    case 'trade':
    case 'borrow':
      return null;
    case 'split':
      return step.parts[1];
    case 'gap':
      return step.gap;
    case 'swap':
      return null;
    case 'skip':
      return step.terms.at(-1) ?? null;
    case 'mul':
    case 'div':
    case 'total':
      return step.result;
    case 'take':
      return step.total;
    case 'hour':
      return step.hour;
    case 'minutes':
      return step.minute;
    case 'clock':
      return step.result;
    case 'ends':
      return step.ends;
    case 'stroke':
      return step.pieces;
    case 'paper':
      return step.deg;
    case 'count':
    case 'equal':
      return step.n;
    case 'name':
      return step.code;
    case 'meet':
    case 'closed':
      return null;
    case 'mark':
      return step.at;
    case 'ticks':
      return step.terms.at(-1) ?? null;
    case 'span':
      return step.length;
    case 'unitRef':
      return null;
    case 'unitPick':
      return unitCode(step.unit);
    case 'per':
      return step.toBig ? step.big : step.small;
  }
}

/**
 * Checks that every step is true arithmetic and that the trace ends on its
 * result. Returns a list of problems (empty = consistent).
 */
export function verifyTrace(trace: StrategyTrace): string[] {
  const errors: string[] = [];
  trace.steps.forEach((s, i) => {
    const bad = (msg: string) => errors.push(`step ${i} (${s.t}): ${msg}`);
    const nonNeg = (...xs: number[]) => xs.every((x) => Number.isInteger(x) && x >= 0);
    switch (s.t) {
      case 'group':
        if (s.parts.reduce((x, y) => x + y, 0) !== s.result || !nonNeg(...s.parts)) bad('parts');
        break;
      case 'split':
        if (s.parts[0] + s.parts[1] !== s.whole || !nonNeg(...s.parts)) bad('parts');
        break;
      case 'gap':
        if (Math.abs(s.to - s.from) !== s.gap) bad('gap');
        break;
      case 'swap':
        break;
      case 'add':
        if (s.a + s.b !== s.result) bad('sum');
        break;
      case 'sub':
        if (s.a - s.b !== s.result || s.result < 0) bad('difference');
        break;
      case 'double':
        if (2 * s.n !== s.result) bad('double');
        break;
      case 'half':
        if (s.n / 2 !== s.result || !Number.isInteger(s.result)) bad('half');
        break;
      case 'place': {
        const ok = s.digits.every((d) => Number.isInteger(d) && d >= 0 && d <= 9);
        const value = s.digits.reduce((acc, d) => acc * 10 + d, 0);
        if (!ok || value !== s.n) bad('digits');
        break;
      }
      case 'digit':
        if (digitAt(s.n, s.place) !== s.digit) bad('digit');
        break;
      case 'trade':
        break;
      case 'between':
        if (!(s.lo <= s.n && s.n <= s.hi)) bad('not between');
        break;
      case 'adjust':
        if ((s.op === '+' ? s.a + s.b : s.a - s.b) !== s.result || s.result < 0) bad('adjust');
        break;
      case 'col': {
        const digits = [s.top, s.bottom, s.digit].every((d) => Number.isInteger(d) && d >= 0);
        if (!digits || s.top > 19 || s.bottom > 9 || s.extra < 0 || s.extra > 1) bad('digits');
        if (s.op === '+') {
          if (s.value !== s.top + s.bottom + s.extra) bad('sum');
          if (s.digit !== s.value % 10 || s.carry !== (s.value - s.digit) / 10) bad('carry');
        } else {
          if (s.value !== s.top + 10 * s.carry - s.bottom - s.extra) bad('difference');
          if (s.value < 0 || s.value > 9 || s.digit !== s.value) bad('digit');
          if (s.carry !== 0 && s.carry !== 1) bad('carry');
        }
        break;
      }
      case 'borrow':
        if (s.nextTop < 1 || s.nextTop > 10 || s.top < 0 || s.top > 9) bad('borrow');
        break;
      case 'skip':
        if (s.terms.length === 0 || s.terms.some((x, k) => x !== s.step * (k + 1))) bad('terms');
        break;
      case 'mul':
        if (s.a * s.b !== s.result || !nonNeg(s.a, s.b)) bad('product');
        break;
      case 'div':
        if (s.b === 0 || s.b * s.result !== s.a || !nonNeg(s.a, s.result)) bad('quotient');
        break;
      case 'take':
        if (!nonNeg(s.value, s.total) || s.value === 0 || s.total < s.value) bad('coin');
        break;
      case 'total':
        if (s.parts.reduce((x, y) => x + y, 0) !== s.result || !nonNeg(...s.parts)) bad('parts');
        break;
      case 'hour':
        if (!Number.isInteger(s.hour) || s.hour < 1 || s.hour > 12) bad('hour');
        break;
      case 'minutes':
        if (!Number.isInteger(s.at) || s.at < 0 || s.at > 11 || s.minute !== s.at * 5)
          bad('minutes');
        break;
      case 'clock':
        if (s.result !== clockTime(s.hour, s.minute) || !isClockTime(s.result)) bad('time');
        break;
      case 'paper': {
        const fit =
          s.deg === 180 ? 'straight' : s.deg === 90 ? 'fits' : s.deg < 90 ? 'smaller' : 'bigger';
        if (fit !== s.fit || s.deg <= 0 || s.deg > 180) bad('paper');
        break;
      }
      case 'stroke':
        if (s.pieces < 1 || s.curved < 0 || s.curved > s.pieces) bad('pieces');
        break;
      case 'count':
        if (!nonNeg(s.n)) bad('count');
        break;
      case 'equal':
        if (s.n < 1 || s.n > s.of) bad('equal');
        break;
      case 'name':
        if (!isGeoCode(s.code)) bad('name');
        break;
      case 'ends':
      case 'meet':
      case 'closed':
        break;
      case 'mark':
        if (!nonNeg(s.at)) bad('mark');
        break;
      case 'ticks':
        if (s.terms.length === 0 || s.terms.some((x, k) => x !== s.from + s.step * (k + 1)))
          bad('terms');
        break;
      case 'span':
        if (s.to - s.from !== s.length || s.length <= 0 || !nonNeg(s.from)) bad('span');
        break;
      case 'unitRef':
        break;
      case 'unitPick':
        if (thingOf(s.thing)?.unit !== s.unit || s.value <= 0) bad('thing');
        break;
      case 'per':
        if (s.small !== s.big * factorOf(s.unit) || !nonNeg(s.big) || s.big === 0) bad('units');
        break;
    }
  });
  const last = trace.steps.at(-1);
  if (!last || stepOutput(last) !== trace.result) errors.push('last step does not give the result');

  // Chained strategies: each step uses what the previous ones produced.
  if (trace.strategy === 'make-ten' || trace.strategy === 'back-through-ten') {
    const core = trace.steps.filter((s) => s.t !== 'swap');
    const [gap, split, first, second] = core;
    if (
      gap?.t !== 'gap' ||
      split?.t !== 'split' ||
      (first?.t !== 'add' && first?.t !== 'sub') ||
      (second?.t !== 'add' && second?.t !== 'sub')
    ) {
      errors.push('unexpected step order');
    } else {
      if (split.parts[0] !== gap.gap) errors.push('split does not use the gap');
      if (first.b !== gap.gap || first.result !== gap.to)
        errors.push('first step does not reach the ten');
      if (second.a !== gap.to || second.b !== split.parts[1])
        errors.push('second step does not use the rest');
    }
  }
  if (trace.strategy === 'compensation') {
    const [gap, mid, fix] = trace.steps;
    if (gap?.t !== 'gap' || (mid?.t !== 'add' && mid?.t !== 'sub') || fix?.t !== 'adjust')
      errors.push('unexpected step order');
    else if (
      (mid.t === 'add' ? mid.a : mid.b) !== gap.to ||
      fix.a !== mid.result ||
      fix.b !== gap.gap ||
      fix.op !== (mid.t === 'add' ? '-' : '+')
    )
      errors.push('the fix does not undo the rounding');
  }
  if (trace.strategy === 'tens-jumps') {
    const jumps = trace.steps.filter((s) => s.t === 'add' || s.t === 'sub');
    jumps.forEach((j, i) => {
      if (j.b % 10 !== 0) errors.push('a jump that is not tens');
      const prev = jumps[i - 1];
      if (prev && prev.result !== j.a) errors.push('jumps do not chain');
    });
  }
  if (trace.strategy.startsWith('column-')) {
    const cols = trace.steps.filter((s) => s.t === 'col');
    const last = trace.steps.at(-1);
    cols.forEach((c, i) => {
      if (c.place !== i) errors.push('columns out of order');
      const prev = cols[i - 1];
      if (trace.strategy !== 'column-sub-borrow' && c.extra !== (prev?.carry ?? 0))
        errors.push('the carry is lost');
      if (trace.strategy === 'column-sub-borrow' && (c.extra !== 0 || c.carry !== 0))
        errors.push('borrowing carries nothing');
    });
    const fromCols = cols.reduce((n, c) => n + c.digit * 10 ** c.place, 0);
    if (last?.t !== 'place' || fromCols !== trace.result)
      errors.push('columns do not give the result');
  }
  // Track C chains: doubling builds on the last double, ×3 adds n to 2n,
  // ×9 takes n from 10n, splitting adds the two parts it made.
  if (trace.strategy === 'times-double') {
    trace.steps.forEach((st, i) => {
      const prev = trace.steps[i - 1];
      if (i > 0 && prev && st.t === 'double' && st.n !== stepOutput(prev))
        errors.push('doubles do not chain');
    });
  }
  if (trace.strategy === 'times-minus') {
    const [ten, fix] = trace.steps;
    if (
      ten?.t !== 'mul' ||
      fix?.t !== 'sub' ||
      ten.a !== 10 ||
      fix.a !== ten.result ||
      fix.b !== ten.b
    )
      errors.push('×9 is not ×10 − ×1');
  }
  if (trace.strategy === 'times-five') {
    const [ten, h] = trace.steps;
    if (ten?.t !== 'mul' || h?.t !== 'half' || ten.a !== 10 || h.n !== ten.result)
      errors.push('×5 is not half of ×10');
  }
  if (trace.strategy === 'times-plus') {
    const sum = trace.steps.at(-1);
    const parts = trace.steps.slice(0, -1).map(stepOutput);
    if (
      sum?.t !== 'add' ||
      !parts.includes(sum.a) ||
      (!parts.includes(sum.b) && sum.b !== sum.a / 2)
    )
      errors.push('the sum does not use the parts');
  }
  if (trace.strategy === 'split-array') {
    const [split, m1, m2, sum] = trace.steps;
    if (split?.t !== 'split' || m1?.t !== 'mul' || m2?.t !== 'mul' || sum?.t !== 'add')
      errors.push('unexpected step order');
    else if (
      m1.a !== split.parts[0] ||
      m2.a !== split.parts[1] ||
      m1.b !== m2.b ||
      sum.a !== m1.result ||
      sum.b !== m2.result
    )
      errors.push('the parts do not make the array');
  }
  if (trace.strategy === 'missing-factor') {
    const [m, d] = trace.steps;
    if (m?.t !== 'mul' || d?.t !== 'div' || m.result !== d.a || m.a !== d.b || m.b !== d.result)
      errors.push('the factor is not the quotient');
  }
  // Track D: money totals that chain, and change jumps that reach the money paid.
  if (trace.strategy === 'count-money' || trace.strategy === 'pay-biggest') {
    let total = 0;
    trace.steps.forEach((st, i) => {
      if (st.t !== 'take') return errors.push(`step ${i} is not a coin`);
      if (!(EURO_PIECES as readonly number[]).includes(st.value)) errors.push('not a euro piece');
      total += st.value;
      if (st.total !== total) errors.push('the running total is wrong');
      const prev = trace.steps[i - 1];
      if (prev?.t === 'take' && prev.value < st.value) errors.push('not biggest first');
    });
  }
  if (trace.strategy === 'read-clock') {
    const [h, m, c] = trace.steps;
    if (h?.t !== 'hour' || m?.t !== 'minutes' || c?.t !== 'clock')
      errors.push('unexpected step order');
    else if (c.hour !== h.hour || c.minute !== m.minute || h.exact !== (m.minute === 0))
      errors.push('the time does not use the hands');
  }
  if (trace.strategy === 'time-up') {
    const gaps = trace.steps.filter((st) => st.t === 'gap');
    gaps.forEach((g, i) => {
      const prev = gaps[i - 1];
      if (prev && prev.to !== g.from) errors.push('jumps do not chain');
      if (g.to <= g.from) errors.push('time goes forward');
    });
    const last = trace.steps.at(-1);
    if (last?.t === 'total' && last.parts.join() !== gaps.map((g) => g.gap).join())
      errors.push('the total does not use the jumps');
    if (
      last?.t === 'add' &&
      (last.a !== gaps[0]?.from ||
        last.result !== gaps.at(-1)?.to ||
        last.b !== gaps.reduce((n, g) => n + g.gap, 0))
    )
      errors.push('the time later does not use the jumps');
  }
  if (trace.strategy === 'change-up') {
    const gaps = trace.steps.filter((st) => st.t === 'gap');
    gaps.forEach((g, i) => {
      const prev = gaps[i - 1];
      if (prev && prev.to !== g.from) errors.push('jumps do not chain');
    });
    const sum = trace.steps.at(-1);
    if (sum?.t === 'total' && sum.parts.join() !== gaps.map((g) => g.gap).join())
      errors.push('the total does not use the jumps');
  }
  if (trace.strategy === 'skip-count' && trace.steps[0]?.t !== 'skip')
    errors.push('skip counting has no skips');
  if (trace.strategy === 'count-up') {
    const [g1, g2, sum] = trace.steps;
    if (g1?.t !== 'gap' || g2?.t !== 'gap' || sum?.t !== 'add')
      errors.push('unexpected step order');
    else if (g1.to !== g2.from || sum.a !== g1.gap || sum.b !== g2.gap)
      errors.push('jumps do not chain');
  }
  // Track G: measuring.
  if (trace.strategy === 'ruler-count') {
    const [a, b, span] = trace.steps;
    if (a?.t !== 'mark' || b?.t !== 'mark' || span?.t !== 'span')
      errors.push('unexpected step order');
    else if (span.from !== a.at || span.to !== b.at) errors.push('the span is not the marks');
  }
  if (trace.strategy === 'unit-sense') {
    const pick = trace.steps.at(-1);
    const refs = trace.steps.slice(0, -1);
    if (pick?.t !== 'unitPick' || refs.some((r) => r.t !== 'unitRef'))
      errors.push('unexpected step order');
    else if (!refs.some((r) => r.t === 'unitRef' && r.unit === pick.unit))
      errors.push('the unit was not compared');
  }
  if (trace.strategy === 'read-scale') {
    if (trace.steps.every((st) => st.t === 'take')) {
      let total = 0;
      trace.steps.forEach((st, i) => {
        if (st.t !== 'take') return;
        if (!(WEIGHTS as readonly number[]).includes(st.value)) errors.push('not a weight');
        total += st.value;
        if (st.total !== total) errors.push('the running total is wrong');
        const prev = trace.steps[i - 1];
        if (prev?.t === 'take' && prev.value < st.value) errors.push('not biggest first');
      });
    } else {
      const [first, second] = trace.steps;
      const ticks = first?.t === 'ticks' ? first : second;
      const base = first?.t === 'mark' ? first.at : 0;
      if (trace.steps.length > 2 || (ticks && ticks.t !== 'ticks'))
        errors.push('unexpected step order');
      else if (ticks?.t === 'ticks' && ticks.from !== base)
        errors.push('the marks do not start at the number');
    }
  }
  if (trace.strategy === 'convert-units') {
    const [first, second] = trace.steps;
    if (first?.t === 'per' && second?.t === 'add' && second.a !== first.small)
      errors.push('the sum does not use the big units');
    if (first?.t === 'half' && second?.t === 'half' && second.n !== first.result)
      errors.push('a quarter is half of the half');
  }
  if (trace.strategy === 'fill-up') {
    const gaps = trace.steps.filter((st) => st.t === 'gap');
    gaps.forEach((g, i) => {
      const prev = gaps[i - 1];
      if (prev && prev.to !== g.from) errors.push('jumps do not chain');
      if (g.to <= g.from) errors.push('filling goes up');
    });
    const sum = trace.steps.at(-1);
    if (sum?.t === 'total' && sum.parts.join() !== gaps.map((g) => g.gap).join())
      errors.push('the total does not use the jumps');
  }
  return errors;
}
