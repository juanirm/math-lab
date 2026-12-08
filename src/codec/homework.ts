import {
  BLOCK_SUPPORTS,
  decodeRaw,
  MAX_BLOCKS,
  type Assignment,
  type Block,
  type BlockResult,
  type HomeworkResult,
} from '../core/homework';
import { SKILL_IDS } from '../core/skills';
import type { SkillId } from '../core/types';
import {
  attempt,
  bool,
  CodecError,
  id,
  int,
  isoDay,
  isoTime,
  list,
  num,
  oneOf,
  opt,
  record,
  text,
} from './validate';

/**
 * Homework and results links (ARCHITECTURE §5) and the homework inside a
 * family config, read through the strict validator (FAMILY-SYNC §10).
 */

export const TITLE_MAX = 120;
export const MESSAGE_MAX = 500;
const SEED_MAX = 64;

export function readBlock(x: unknown, path: string): Block {
  const r = record(x, path, [
    'id',
    'kind',
    'skill',
    'support',
    'hints',
    'count',
    'game',
    'level',
    'rounds',
  ]);
  const base = {
    id: id(r.id, `${path}.id`),
    skill: oneOf(r.skill, `${path}.skill`, SKILL_IDS) as SkillId,
    support: oneOf(r.support, `${path}.support`, BLOCK_SUPPORTS),
    hints: bool(r.hints, `${path}.hints`),
  };
  const kind = oneOf(r.kind, `${path}.kind`, ['exercise', 'game'] as const);
  if (kind === 'exercise') {
    if (r.game !== undefined || r.level !== undefined || r.rounds !== undefined) {
      throw new CodecError(path);
    }
    return { ...base, kind, count: int(r.count, `${path}.count`, 1, 50) };
  }
  if (r.count !== undefined) throw new CodecError(`${path}.count`);
  return {
    ...base,
    kind,
    game: id(r.game, `${path}.game`, 24),
    level: id(r.level, `${path}.level`, 24),
    rounds: int(r.rounds, `${path}.rounds`, 1, 20),
  };
}

export function readAssignment(x: unknown, path = 'assignment'): Assignment {
  const r = record(x, path, [
    'v',
    'id',
    'title',
    'message',
    'due',
    'seed',
    'reward',
    'blocks',
    'createdAt',
  ]);
  int(r.v, `${path}.v`, 1, 1);
  const message = opt(r.message, (v) => text(v, `${path}.message`, MESSAGE_MAX));
  const due = opt(r.due, (v) => isoDay(v, `${path}.due`));
  const blocks = list(r.blocks, `${path}.blocks`, MAX_BLOCKS, readBlock);
  if (!blocks.length) throw new CodecError(`${path}.blocks`);
  return {
    v: 1,
    id: id(r.id, `${path}.id`),
    title: text(r.title, `${path}.title`, TITLE_MAX, { min: 1 }),
    ...(message !== undefined ? { message } : {}),
    ...(due !== undefined ? { due } : {}),
    seed: id(r.seed, `${path}.seed`, SEED_MAX),
    reward: int(r.reward, `${path}.reward`, 0, 100),
    blocks,
    createdAt: isoTime(r.createdAt, `${path}.createdAt`),
  };
}

function readBlockResult(x: unknown, path: string): BlockResult {
  const r = record(x, path, ['blockId', 'correct', 'total', 'ms', 'helped', 'answers']);
  const answers = opt(r.answers, (v) =>
    list(v, `${path}.answers`, 50, (a, p) => (a === null ? null : num(a, p, -1e7, 1e7))),
  );
  return {
    blockId: id(r.blockId, `${path}.blockId`),
    correct: int(r.correct, `${path}.correct`, 0, 1000),
    total: int(r.total, `${path}.total`, 0, 1000),
    ms: int(r.ms, `${path}.ms`, 0, 1e9),
    helped: int(r.helped, `${path}.helped`, 0, 1000),
    ...(answers !== undefined ? { answers } : {}),
  };
}

export function readResult(x: unknown, path = 'result'): HomeworkResult {
  const r = record(x, path, [
    'v',
    'id',
    'assignmentId',
    'title',
    'kid',
    'seed',
    'blocks',
    'results',
    'startedAt',
    'finishedAt',
  ]);
  int(r.v, `${path}.v`, 1, 1);
  return {
    v: 1,
    id: id(r.id, `${path}.id`, 160),
    assignmentId: id(r.assignmentId, `${path}.assignmentId`),
    title: text(r.title, `${path}.title`, TITLE_MAX, { min: 1 }),
    kid: text(r.kid, `${path}.kid`, 24, { min: 1 }),
    seed: id(r.seed, `${path}.seed`, SEED_MAX),
    blocks: list(r.blocks, `${path}.blocks`, MAX_BLOCKS, readBlock),
    results: list(r.results, `${path}.results`, MAX_BLOCKS, readBlockResult),
    startedAt: isoTime(r.startedAt, `${path}.startedAt`),
    finishedAt: isoTime(r.finishedAt, `${path}.finishedAt`),
  };
}

export const parseAssignment = (x: unknown) => attempt(() => readAssignment(x));
export const parseResult = (x: unknown) => attempt(() => readResult(x));

export const decodeAssignment = (code: string) => parseAssignment(decodeRaw(code));
export const decodeResult = (code: string) => parseResult(decodeRaw(code));
