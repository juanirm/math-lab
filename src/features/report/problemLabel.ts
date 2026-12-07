import { digitalTime } from '../../core/clock';
import type { SkillId } from '../../core/types';

export interface LabelFormat {
  num(n: number): string;
  money(cents: number): string;
  /** Geometry: a GEO name ("rhombus") in the parent's language. */
  geo?(name: string): string;
}

const ARITH = /^(\d+)([+-])(\d+)(?::(?:up|col))?$/;
const MISSING = /^(\d+)=(\d+)\+\?$/;
const TIMES = /^[gast]:(\d+)x(\d+)$/;

/**
 * A problem key (Problem.key) as the parent reads it in the report: "8 + 5",
 * "6 × 7", "3:15". Null for keys that say nothing on their own (a picture to
 * count, a number line), which the report leaves out.
 */
export function problemLabel(skill: SkillId, key: string, f: LabelFormat): string | null {
  const track = skill[0];
  let m: RegExpExecArray | null;
  if (track === 'F') {
    // "quad:rhombus", "find:angle:acute"; counts ("countRight:2") say nothing alone.
    m = /^(?:find:)?(\w+):([a-zA-Z]+)$/.exec(key);
    return m && f.geo ? f.geo(m[2]!) : null;
  }
  if (track === 'G') {
    // "r:2-9" is a ruler, "cv:length:small:2:35:" 2 m 35 cm; the rest need their picture.
    if ((m = /^r:(\d+)-(\d+)$/.exec(key))) return `📏 ${m[1]} → ${m[2]}`;
    if ((m = /^cv:(\w+):(small|big):(\d+):(\d+):(\d?)$/.exec(key))) {
      const q = m[1] as 'length';
      const u = { length: ['m', 'cm'], mass: ['kg', 'g'], capacity: ['L', 'ml'] }[q] ?? ['', ''];
      const [big, small] = [Number(m[3]), Number(m[4])];
      if (m[2] === 'big') return `${f.num(small)} ${u[1]} → ${u[0]}`;
      if (m[5]) return `${m[5] === '2' ? '½' : '¼'} ${u[0]} → ${u[1]}`;
      return `${[big ? `${f.num(big)} ${u[0]}` : '', small ? `${f.num(small)} ${u[1]}` : ''].filter(Boolean).join(' ')} → ${u[1]}`;
    }
    if ((m = /^f:(\w+):(\d+)\/(\d+)$/.exec(key))) {
      const u = { length: 'cm', mass: 'g', capacity: 'ml' }[m[1] as 'length'] ?? '';
      return `${f.num(Number(m[2]))} → ${f.num(Number(m[3]))} ${u}`;
    }
    return null;
  }
  if (track === 'E') {
    if ((m = /^(?:clk|set):(\d+):(\d\d)$/.exec(key))) return `${m[1]}:${m[2]}`;
    if ((m = /^d:(\d+)-(\d+)$/.exec(key)))
      return `${digitalTime(Number(m[1]))} → ${digitalTime(Number(m[2]))}`;
    if ((m = /^l:(\d+)\+(\d+)$/.exec(key))) return `${digitalTime(Number(m[1]))} + ${m[2]} min`;
    return null;
  }
  if (track === 'D') {
    if ((m = /^p:(\d+)$/.exec(key))) return f.money(Number(m[1]));
    if ((m = /^c:(\d+)\/(\d+)$/.exec(key)))
      return `${f.money(Number(m[2]))} − ${f.money(Number(m[1]))}`;
    if ((m = /^m:([\d+]+)$/.exec(key)))
      return m[1]!
        .split('+')
        .map((c) => f.money(Number(c)))
        .join(' + ');
    return null;
  }
  if ((m = TIMES.exec(key))) return `${f.num(Number(m[1]))} × ${f.num(Number(m[2]))}`;
  if ((m = /^d:(\d+)\/(\d+):\w+$/.exec(key)) && track === 'C')
    return `${f.num(Number(m[1]))} ÷ ${f.num(Number(m[2]))}`;
  if ((m = ARITH.exec(key)))
    return `${f.num(Number(m[1]))} ${m[2] === '+' ? '+' : '−'} ${f.num(Number(m[3]))}`;
  if ((m = MISSING.exec(key))) return `${f.num(Number(m[1]))} = ${f.num(Number(m[2]))} + ?`;
  if ((m = /^half:(\d+)$/.exec(key))) return `½ · ${f.num(Number(m[1]))}`;
  return null;
}
