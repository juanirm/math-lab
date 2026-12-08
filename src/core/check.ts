import {
  FIRST_TIME,
  handsSwapped,
  hourAsHundred,
  hourOf,
  LAST_TIME,
  CLOCK_GRAIN,
  minuteOf,
  onDial,
} from './clock';
import { PAIR, rulerEndSlip, unitSlips } from './measure';
import { EURO_PIECES, type Problem } from './types';

export const MISCONCEPTIONS = [
  /** One off: typical slip when counting by ones. */
  'off-by-one',
  /** Ten off on a bridging problem: lost the ten. */
  'off-by-ten',
  /** Added instead of subtracting, or the reverse. */
  'wrong-operation',
  /** Answered with a number already on screen (e.g. the known part). */
  'echoed-number',
  /** The right digits in the wrong places: 74 for 47, 345 for 3.405. */
  'place-slip',
  /** A column sum without the carry, or a subtraction digit by digit "small from big". */
  'lost-carry',
  /** The fact next door in the table: 7 × 6 answered as 7 × 7 or 6 × 6 (C). */
  'neighbour-fact',
  /** Money: one coin or note left out, or counted twice (D1–D3). */
  'missed-coin',
  /** Change one euro off: 5 € − 3,40 € as 2,60 € (euros and cents done apart, D4). */
  'euro-off',
  /** Time: the long hand read as the hour and the short one as the minutes (E1–E3). */
  'hands-swapped',
  /** Time: the right minutes an hour off, often 2:45 read as 3:45 (E1–E4). */
  'hour-off',
  /** Time: the number the long hand points at taken as the minutes (3:20 as 3:04). */
  'minute-number',
  /** Time: an hour taken as 100 minutes (4:15 − 3:40 = 75, E4). */
  'hour-as-100',
  /** Geometry: a turned figure named by its look (a tilted square as a rhombus, F2, F6). */
  'turned-shape',
  /** Geometry: one side or corner more or less (a hexagon named a pentagon, F4). */
  'miscounted-sides',
  /** Measuring: the number at the end of the ruler read, though the thing did not start at 0 (G1). */
  'ruler-zero',
  /** Units: the wrong number of small units in a big one (2 kg as 200 g), or 2 m 5 cm as 25 cm (G4). */
  'unit-slip',
  /** Weighing: one weight left out or counted twice (G3). */
  'missed-weight',
] as const;
export type Misconception = (typeof MISCONCEPTIONS)[number];

export interface CheckResult {
  correct: boolean;
  misconception?: Misconception;
}

/** check(problem, response) (ARCHITECTURE §4.3). */
export function check(problem: Problem, response: number): CheckResult {
  if (Math.abs(response - problem.answer) <= (problem.tolerance ?? 0)) return { correct: true };
  const misconception = detect(problem, response);
  return misconception ? { correct: false, misconception } : { correct: false };
}

/** Skills where an answer ten off means a ten was lost or added. */
const TEN_SLIP = new Set(['A8', 'A9', 'B5', 'B6', 'B7']);

/** Column answer with every carry dropped (+), or "small from big" in each column (−). */
export function noCarryAnswer(a: number, op: '+' | '-', b: number): number {
  let out = 0;
  for (let p = 0, f = 1; p < 4; p++, f *= 10) {
    const x = Math.floor(a / f) % 10;
    const y = Math.floor(b / f) % 10;
    out += f * (op === '+' ? (x + y) % 10 : Math.abs(x - y));
  }
  return out;
}

const sortedDigits = (n: number) => String(n).replace(/0/g, '').split('').sort().join('');

/** The two factors of a × prompt (groups × size, rows × cols). */
const factors = (p: Problem['prompt']): [number, number] | null =>
  p.kind === 'times' ? [p.a, p.b] : p.kind === 'groups' ? [p.groups, p.size] : null;

function detect(problem: Problem, r: number): Misconception | undefined {
  const p = problem.prompt;
  if (p.kind === 'shape') {
    if (r === p.decoy) return 'turned-shape';
    const counted = ['sides', 'countSides', 'countVertices'].includes(p.ask);
    return counted && Math.abs(r - problem.answer) === 1 ? 'miscounted-sides' : undefined;
  }
  if (p.kind === 'unit') return undefined;
  if (p.kind === 'ruler') {
    if (r === rulerEndSlip(p.from, p.to)) return 'ruler-zero';
  }
  if (p.kind === 'weights' && p.items.includes(Math.abs(r - problem.answer)))
    return 'missed-weight';
  if (p.kind === 'convert') {
    if (p.to === 'small' && !p.part && unitSlips(p.quantity, p.big, p.small).includes(r))
      return 'unit-slip';
    if (p.to === 'small' && p.part && convertPartSlips(p.quantity, p.part).includes(r))
      return 'unit-slip';
    if (p.to === 'big' && [p.small / 10, p.small / 100, p.small / 1000].includes(r))
      return 'unit-slip';
    if (p.to === 'big' && r === p.small) return 'echoed-number';
  }
  if (p.kind === 'fill' && (r === p.have || r === p.target)) return 'echoed-number';
  const f = factors(p);
  if (f) {
    if (r === f[0] + f[1]) return 'wrong-operation';
    if (r !== problem.answer && f.includes(Math.abs(r - problem.answer))) return 'neighbour-fact';
    if (f.includes(r)) return 'echoed-number';
  }
  if (p.kind === 'money' && p.items.includes(Math.abs(r - problem.answer))) return 'missed-coin';
  // Paying: one piece too many or too few in the tray.
  if (p.kind === 'pay' && (EURO_PIECES as readonly number[]).includes(Math.abs(r - p.price)))
    return 'missed-coin';
  if (p.kind === 'change') {
    if (r === p.price + p.paid) return 'wrong-operation';
    if (r === p.price || r === p.paid) return 'echoed-number';
    if (Math.abs(r - problem.answer) === 100 && p.price % 100 !== 0) return 'euro-off';
  }
  if (p.kind === 'clock' || p.kind === 'setClock' || p.kind === 'later') {
    const a = problem.answer;
    if (p.kind !== 'later' && r === handsSwapped(a) && r !== a) return 'hands-swapped';
    if (minuteOf(r) === minuteOf(a) && [onDial(a + 60), onDial(a - 60)].includes(r))
      return 'hour-off';
    const m = minuteOf(a);
    if (p.kind !== 'later' && hourOf(r) === hourOf(a) && m >= 10 && minuteOf(r) === m / 5)
      return 'minute-number';
  }
  if (p.kind === 'duration') {
    if (r === hourAsHundred(p.start, p.end) && r !== problem.answer) return 'hour-as-100';
    if (Math.abs(r - problem.answer) === 60) return 'hour-off';
  }
  if (p.kind === 'divide') {
    if (r === p.a - p.b || r === p.a * p.b) return 'wrong-operation';
    if (r === p.a || r === p.b) return 'echoed-number';
  }
  if (p.kind === 'binary' || p.kind === 'column') {
    if (p.op === '-' && r === p.a + p.b) return 'wrong-operation';
    if (p.op === '+' && r === Math.abs(p.a - p.b)) return 'wrong-operation';
  }
  if (p.kind === 'column' && r === noCarryAnswer(p.a, p.op, p.b)) return 'lost-carry';
  if (
    p.kind === 'build' &&
    r !== problem.answer &&
    sortedDigits(r) === sortedDigits(problem.answer)
  )
    return 'place-slip';
  if (TEN_SLIP.has(problem.skill) && Math.abs(r - problem.answer) === 10) {
    return 'off-by-ten';
  }
  if (p.kind === 'column' && [10, 100].includes(Math.abs(r - problem.answer))) return 'off-by-ten';
  const onScreen =
    p.kind === 'missing'
      ? [p.total, p.known]
      : p.kind === 'binary' || p.kind === 'column'
        ? [p.a, p.b]
        : [];
  if (onScreen.includes(r)) return 'echoed-number';
  if (Math.abs(r - problem.answer) === 1) return 'off-by-one';
  return undefined;
}

/**
 * Plausible wrong answers, most tempting first (the misconceptions above),
 * within `range`, without the answer.
 */
export function distractors(problem: Problem, range: [number, number] = [0, 20]): number[] {
  const a = problem.answer;
  const p = problem.prompt;
  // Geometry: the other names in play, the tempting one first; counts one off first.
  if (p.kind === 'shape') {
    const near = p.options.filter((o) => Math.abs(o - a) === 1);
    return [
      ...new Set([...(p.decoy !== undefined ? [p.decoy] : []), ...near, ...p.options]),
    ].filter((o) => o !== a);
  }
  // Units: the other units in play.
  if (p.kind === 'unit') return p.options.filter((o) => o !== a);
  const candidates = problem.skill.startsWith('G')
    ? measureDistractors(problem)
    : problem.skill.startsWith('E')
      ? timeDistractors(problem)
      : problem.skill.startsWith('D')
        ? moneyDistractors(problem)
        : problem.skill.startsWith('C')
          ? timesDistractors(problem)
          : a >= 20 || problem.skill.startsWith('B')
            ? bigDistractors(problem)
            : [
                a + 1,
                a - 1,
                p.kind === 'binary' ? (p.op === '+' ? Math.abs(p.a - p.b) : p.a + p.b) : a + 2,
                problem.skill === 'A8' || problem.skill === 'A9' ? a + 10 : a - 2,
                a + 2,
                a - 2,
                a + 3,
                a - 3,
                a + 4,
                a - 4,
                a + 5,
                a - 5,
                a + 6,
                a - 6,
              ];
  const out: number[] = [];
  for (const c of candidates) {
    if (c >= range[0] && c <= range[1] && c !== a && !out.includes(c)) out.push(c);
  }
  return out;
}

const reversed = (n: number) => Number(String(n).split('').reverse().join(''));

/** Track B: the place-value slips first (a ten or a hundred off, swapped digits, lost carry). */
function bigDistractors(problem: Problem): number[] {
  const a = problem.answer;
  const p = problem.prompt;
  const out: number[] = [];
  if (p.kind === 'digit') {
    // The other digits of the number are the tempting wrong answers.
    out.push(...String(p.n).split('').map(Number));
    out.push(a + 1, a - 1, a + 2, a - 2, a + 3, a - 3, a + 4, a - 4, a + 5, a - 5);
    return out;
  }
  if (p.kind === 'column')
    out.push(noCarryAnswer(p.a, p.op, p.b), a + 10, a - 10, a + 100, a - 100);
  if (p.kind === 'build') {
    const n = String(a);
    out.push(reversed(a), Number(n.replace(/0/g, '')), a + 10, a - 10);
    if (a >= 100) out.push(a + 100, a - 100);
  }
  if (p.kind === 'binary' && p.op === '+') out.push(a + 10, a - 10, Math.abs(p.a - p.b));
  if (p.kind === 'binary' && p.op === '-') out.push(a + 10, a - 10, p.a + p.b);
  if (p.kind === 'sequence') out.push(p.terms.at(-1)! + 1, a + 10, a - 1, a + 1);
  out.push(a + 1, a - 1, reversed(a), a + 11, a - 11, a + 9, a - 9, a + 20, a - 20, a + 2, a - 2);
  out.push(a + 3, a - 3, a + 30, a - 30);
  return out;
}

/** Track C: the neighbouring facts first, then the sum, then near misses. */
function timesDistractors(problem: Problem): number[] {
  const a = problem.answer;
  const p = problem.prompt;
  const f = factors(p);
  const out: number[] = [];
  if (f) {
    const [x, y] = f;
    out.push(x * (y + 1), x * (y - 1), (x + 1) * y, (x - 1) * y, x + y);
    out.push(a + 10, a - 10, a + 1, a - 1, a + 2, a - 2, x * (y + 2), x * (y - 2));
  }
  if (p.kind === 'divide') out.push(a + 1, a - 1, a + 2, a - 2, p.a - p.b, a + 3, a - 3, p.b);
  out.push(a + 4, a - 4, a + 5, a - 5, a + 6, a - 6);
  return out;
}

/** Track D: a coin left out or counted twice, a euro off, then near amounts. Cents. */
function moneyDistractors(problem: Problem): number[] {
  const a = problem.answer;
  const p = problem.prompt;
  const out: number[] = [];
  if (p.kind === 'money') {
    const kinds = [...new Set(p.items)].sort((x, y) => y - x);
    kinds.forEach((v) => out.push(a - v, a + v));
  }
  if (p.kind === 'change') out.push(a + 100, a - 100, p.price, a + 10, a - 10, p.paid);
  const unit = a % 100 === 0 ? 100 : 10;
  out.push(a + unit, a - unit, a + 2 * unit, a - 2 * unit, a + 50, a - 50, a + 100, a - 100);
  out.push(a + 5 * unit, a - 5 * unit, a + 3 * unit, a - 3 * unit);
  return out;
}

/**
 * Track E: the clock slips first (an hour off, hands swapped, the number
 * read as minutes), then times nearby. Clock answers stay on the minutes the
 * level uses, so a choice never gives itself away; durations add the hour
 * taken as 100.
 */
function timeDistractors(problem: Problem): number[] {
  const a = problem.answer;
  const p = problem.prompt;
  if (p.kind === 'duration') {
    const out = [hourAsHundred(p.start, p.end), a + 60, a - 60, a + 10, a - 10, a + 5, a - 5];
    out.push(a + 15, a - 15, a + 30, a - 30, a + 20, a - 20);
    return out;
  }
  const grain = p.kind === 'later' ? 5 : (CLOCK_GRAIN[problem.skill] ?? 5);
  const out = [onDial(a + 60), onDial(a - 60)];
  const swapped = handsSwapped(a);
  if (p.kind !== 'later' && swapped !== null) out.push(swapped);
  if (p.kind !== 'later' && minuteOf(a) >= 10) out.push(a - minuteOf(a) + minuteOf(a) / 5);
  for (const d of [grain, -grain, 2 * grain, -2 * grain, 3 * grain, -3 * grain])
    out.push(onDial(a + d));
  out.push(onDial(a + 120), onDial(a - 120), onDial(a + 180), onDial(a + 360));
  return out.filter((x) => minuteOf(x) % grain === 0);
}

/** ½ kg read with 100 g to the kg (50 g), or a quarter taken as a half (G4). */
function convertPartSlips(quantity: keyof typeof PAIR, part: 2 | 4): number[] {
  const { factor } = PAIR[quantity];
  const other = [10, 100, 1000].filter((f) => f !== factor).map((f) => f / part);
  return [...other, factor / (part === 2 ? 4 : 2)].filter(Number.isInteger);
}

/**
 * Track G: the measuring slips first (the end of the ruler, the wrong number
 * of small units in a big one, a weight left out), then amounts on the
 * same grain, so a choice never gives itself away.
 */
function measureDistractors(problem: Problem): number[] {
  const a = problem.answer;
  const p = problem.prompt;
  const out: number[] = [];
  if (p.kind === 'ruler') {
    if (p.from > 0) out.push(p.to);
    out.push(a + 1, a - 1, a + 2, a - 2, p.from, a + 3, a - 3);
  }
  if (p.kind === 'jug') {
    out.push(a + p.step, a - p.step, a + 2 * p.step, a - 2 * p.step, a + p.label, a - p.label);
    out.push(a + 3 * p.step, a - 3 * p.step, a + 4 * p.step, a - 4 * p.step, a + 5 * p.step);
    return out.filter((x) => x > 0 && x <= p.max);
  }
  if (p.kind === 'weights') {
    const kinds = [...new Set(p.items)].sort((x, y) => y - x);
    kinds.forEach((v) => out.push(a - v, a + v));
    out.push(a + 100, a - 100, a + 50, a - 50, a + 200, a - 200, a + 1000);
  }
  if (p.kind === 'convert') {
    if (p.to === 'big') out.push(p.small / 10, p.small / 100, a + 1, a - 1, a * 10, a + 2);
    else if (p.part) {
      const { factor } = PAIR[p.quantity];
      out.push(...convertPartSlips(p.quantity, p.part), factor / 3, factor, factor / 5);
    } else {
      const { factor } = PAIR[p.quantity];
      out.push(...unitSlips(p.quantity, p.big, p.small), a + factor, a - factor);
      out.push(a + 10, a - 10, a + 100, a - 100);
    }
  }
  if (p.kind === 'fill') {
    const unit = a % 100 === 0 ? 100 : 10;
    out.push(a + unit, a - unit, a + 100, a - 100, a + 2 * unit, a - 2 * unit, p.have);
    out.push(a + 50, a - 50, a + 5 * unit, a - 5 * unit);
  }
  return out.filter((x) => Number.isInteger(x) && x > 0);
}

/**
 * The range answers and choices can come from: 0..20 for Track A, wider for
 * the bigger numbers of Track B, 0..9 for "which digit".
 */
export function answerRange(problem: Problem): [number, number] {
  const p = problem.prompt;
  if (p.kind === 'missing') return [0, p.total];
  if (p.kind === 'digit') return [0, 9];
  if (p.kind === 'shape') return [0, 100];
  if (p.kind === 'unit') return [0, 6];
  if (problem.skill.startsWith('G')) return [1, 100000];
  if (problem.skill.startsWith('C')) return [0, 100];
  if (problem.skill.startsWith('D')) return [1, 10000];
  if (p.kind === 'duration') return [5, 720];
  if (problem.skill.startsWith('E')) return [FIRST_TIME, LAST_TIME];
  if (problem.answer <= 20 && !problem.skill.startsWith('B')) return [0, 20];
  return [0, 9999];
}

/**
 * Answer choices for tap-to-answer games: the answer plus the most plausible
 * distractors, shuffled by the caller's order function.
 */
export function choicesFor(
  problem: Problem,
  count: number,
  order: <T>(xs: readonly T[]) => T[],
  range: [number, number] = [0, 20],
): number[] {
  return order([problem.answer, ...distractors(problem, range).slice(0, count - 1)]);
}

/**
 * Two sets of choices that agree: `many` to answer from memory (harder to
 * guess), and `few`, a subset of `many` with the most tempting distractors,
 * once the help is on screen. Both keep the same on-screen order.
 */
export function choiceSets(
  problem: Problem,
  order: <T>(xs: readonly T[]) => T[],
  range: [number, number] = [0, 20],
  sizes: { many: number; few: number } = { many: 8, few: 4 },
): { many: number[]; few: number[] } {
  const d = distractors(problem, range);
  const many = order([problem.answer, ...d.slice(0, sizes.many - 1)]);
  const keep = new Set([problem.answer, ...d.slice(0, sizes.few - 1)]);
  return { many, few: many.filter((x) => keep.has(x)) };
}
