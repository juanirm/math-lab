import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { generateBlock, getGenerator } from './generators';
import { createRng, deriveSeed, hashSeed, type Rng } from './rng';
import { SKILL_IDS } from './skills';
import { SUPPORT_LEVELS, type Problem, type Seed, type SkillId, type SupportLevel } from './types';

/**
 * Homework without a backend (ARCHITECTURE §5). An assignment holds settings
 * and a seed, never the problems: they are regenerated from `seed + block`.
 */

export type BlockSupport = 'adaptive' | SupportLevel;
export const BLOCK_SUPPORTS: readonly BlockSupport[] = ['adaptive', ...SUPPORT_LEVELS];

interface BlockBase {
  id: string;
  skill: SkillId;
  support: BlockSupport;
  /** Picture help allowed (after the kid's usual delay). */
  hints: boolean;
}
/** N problems of one skill, answer only. */
export interface ExerciseBlock extends BlockBase {
  kind: 'exercise';
  count: number;
}
/** A game round at a map stage (game + level). */
export interface GameBlock extends BlockBase {
  kind: 'game';
  game: string;
  level: string;
  rounds: number;
}
export type Block = ExerciseBlock | GameBlock;

export interface Assignment {
  v: 1;
  id: string;
  title: string;
  message?: string;
  /** ISO date (YYYY-MM-DD) */
  due?: string;
  seed: Seed;
  /** Extra gems on top of the homework bonus (0 = none). */
  reward: number;
  blocks: Block[];
  createdAt: string;
}

export const COUNTS = [5, 10, 15, 20] as const;
export const ROUNDS = [5, 10] as const;
export const REWARDS = [0, 10, 20, 50] as const;
export const MAX_BLOCKS = 8;

/** Each kid gets different numbers from the same assignment (DESIGN §3.4). */
export function seedForKid(seed: Seed, profileId: string): Seed {
  return deriveSeed(seed, 'kid', profileId);
}

export function blockProblems(seed: Seed, block: ExerciseBlock): Problem[] {
  const gen = getGenerator(block.skill);
  if (!gen) return [];
  return generateBlock(gen, deriveSeed(seed, block.id), gen.defaults, block.count);
}

/** A game block's rounds are reproducible too. */
export function blockRng(seed: Seed, block: GameBlock): Rng {
  return createRng(deriveSeed(seed, block.id));
}

export const blockSize = (b: Block) => (b.kind === 'exercise' ? b.count : b.rounds);
export const totalItems = (blocks: readonly Block[]) =>
  blocks.reduce((n, b) => n + blockSize(b), 0);

// ---------- results ----------

export interface BlockResult {
  blockId: string;
  correct: number;
  total: number;
  /** Time spent on the block. */
  ms: number;
  /** Problems answered after the picture help appeared. */
  helped: number;
  /** Exercise blocks: the kid's first answer per problem (null = "no lo sé"). */
  answers?: (number | null)[];
}

export interface HomeworkResult {
  v: 1;
  /** `<assignmentId>:<kid seed>`, so the same result saved twice stays one. */
  id: string;
  assignmentId: string;
  title: string;
  /** The kid's nickname (shown to the parent only). */
  kid: string;
  /** The kid's own seed: with `blocks` it regenerates every problem. */
  seed: Seed;
  blocks: Block[];
  results: BlockResult[];
  startedAt: string;
  finishedAt: string;
}

export interface Missed {
  blockId: string;
  problem: Problem;
  given: number | null;
}

/** The problems a kid got wrong, regenerated from the seed. */
export function missedProblems(r: Pick<HomeworkResult, 'seed' | 'blocks' | 'results'>): Missed[] {
  const out: Missed[] = [];
  for (const block of r.blocks) {
    if (block.kind !== 'exercise') continue;
    const res = r.results.find((x) => x.blockId === block.id);
    if (!res?.answers) continue;
    blockProblems(r.seed, block).forEach((problem, i) => {
      const given = res.answers![i];
      if (given === undefined) return;
      if (given !== problem.answer) out.push({ blockId: block.id, problem, given });
    });
  }
  return out;
}

export function resultTotals(r: Pick<HomeworkResult, 'results'>) {
  return r.results.reduce(
    (t, b) => ({
      correct: t.correct + b.correct,
      total: t.total + b.total,
      ms: t.ms + b.ms,
      helped: t.helped + b.helped,
    }),
    { correct: 0, total: 0, ms: 0, helped: 0 },
  );
}

// ---------- links (ARCHITECTURE §5.2–5.3) ----------

/**
 * `JSON → lz-string (URL-safe) + "." + checksum`. The checksum only makes a
 * typo or a casually edited link obvious; it is not security.
 */
export function encode(value: unknown): string {
  const json = JSON.stringify(value);
  return `${compressToEncodedURIComponent(json)}.${checksum(json)}`;
}

function decodeRaw(code: string): unknown {
  const dot = code.lastIndexOf('.');
  if (dot < 1) return null;
  const json = decompressFromEncodedURIComponent(code.slice(0, dot));
  if (!json || checksum(json) !== code.slice(dot + 1)) return null;
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

const checksum = (s: string) => (hashSeed(s) % 36 ** 4).toString(36).padStart(4, '0');

export function decodeAssignment(code: string): Assignment | null {
  const raw = decodeRaw(code);
  return isAssignment(raw) ? raw : null;
}

export function decodeResult(code: string): HomeworkResult | null {
  const raw = decodeRaw(code);
  if (!isObject(raw) || raw.v !== 1) return null;
  const ok =
    typeof raw.id === 'string' &&
    typeof raw.assignmentId === 'string' &&
    typeof raw.title === 'string' &&
    typeof raw.kid === 'string' &&
    typeof raw.seed === 'string' &&
    typeof raw.startedAt === 'string' &&
    typeof raw.finishedAt === 'string' &&
    Array.isArray(raw.blocks) &&
    raw.blocks.every(isBlock) &&
    Array.isArray(raw.results) &&
    raw.results.every(isBlockResult);
  return ok ? (raw as unknown as HomeworkResult) : null;
}

// ---------- validation (links come from outside) ----------

function isObject(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}
const isCount = (n: unknown, max: number): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= max;

function isBlock(x: unknown): x is Block {
  if (!isObject(x)) return false;
  const base =
    typeof x.id === 'string' &&
    SKILL_IDS.includes(x.skill as SkillId) &&
    BLOCK_SUPPORTS.includes(x.support as BlockSupport) &&
    typeof x.hints === 'boolean';
  if (!base) return false;
  if (x.kind === 'exercise') return isCount(x.count, 50) && (x.count as number) > 0;
  if (x.kind === 'game') {
    return (
      typeof x.game === 'string' &&
      typeof x.level === 'string' &&
      isCount(x.rounds, 20) &&
      (x.rounds as number) > 0
    );
  }
  return false;
}

function isBlockResult(x: unknown): x is BlockResult {
  if (!isObject(x)) return false;
  return (
    typeof x.blockId === 'string' &&
    isCount(x.correct, 1000) &&
    isCount(x.total, 1000) &&
    typeof x.ms === 'number' &&
    isCount(x.helped, 1000) &&
    (x.answers === undefined ||
      (Array.isArray(x.answers) && x.answers.every((a) => a === null || typeof a === 'number')))
  );
}

export function isAssignment(x: unknown): x is Assignment {
  if (!isObject(x) || x.v !== 1) return false;
  return (
    typeof x.id === 'string' &&
    typeof x.title === 'string' &&
    x.title.length <= 120 &&
    (x.message === undefined || (typeof x.message === 'string' && x.message.length <= 500)) &&
    (x.due === undefined || (typeof x.due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.due))) &&
    typeof x.seed === 'string' &&
    isCount(x.reward, 100) &&
    typeof x.createdAt === 'string' &&
    Array.isArray(x.blocks) &&
    x.blocks.length > 0 &&
    x.blocks.length <= MAX_BLOCKS &&
    x.blocks.every(isBlock)
  );
}
