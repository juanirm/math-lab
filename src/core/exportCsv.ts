import type { Attempt } from './attempts';
import type { SkillRow } from './skillTable';
import { dayKey } from './time';

/**
 * The "Datos (CSV)" export (FAMILY-SYNC §11): answers and skills for a
 * spreadsheet. Pure: the caller passes the words, in the parent's language.
 * Spanish spreadsheets expect `;` between fields and a decimal comma.
 */

export interface CsvStyle {
  sep: ',' | ';';
  decimal: '.' | ',';
}

export const csvStyle = (locale: string): CsvStyle =>
  locale.startsWith('en') ? { sep: ',', decimal: '.' } : { sep: ';', decimal: ',' };

/**
 * One field: quoted when needed, and a leading `= + - @` defused so a
 * spreadsheet never runs a cell as a formula.
 */
export function csvField(value: string | number | null, style: CsvStyle): string {
  if (value === null) return '';
  let s =
    typeof value === 'number'
      ? String(value).replace('.', style.decimal)
      : value.replace(/\r?\n/g, ' ');
  if (typeof value === 'string' && /^[=+\-@\t]/.test(s)) s = `'${s}`;
  return /["\r\n]/.test(s) || s.includes(style.sep) ? `"${s.replace(/"/g, '""')}"` : s;
}

const pad = (n: number) => String(n).padStart(2, '0');
/** "2026-12-09 00:13" in the device's own time zone. */
export function localTime(iso: string): string {
  const d = new Date(iso);
  return `${dayKey(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const csvLine = (fields: (string | number | null)[], style: CsvStyle) =>
  fields.map((f) => csvField(f, style)).join(style.sep);

/** With a byte-order mark so spreadsheets read the accents right. */
export const csvText = (lines: string[]) => `\uFEFF${lines.join('\r\n')}\r\n`;

export interface AnswerWords {
  headers: [
    kid: string,
    date: string,
    skill: string,
    problem: string,
    answer: string,
    right: string,
    seconds: string,
    help: string,
    hints: string,
    hard: string,
  ];
  yes: string;
  no: string;
  skillName(id: string): string;
  support(level: Attempt['support']): string;
}

export function answersCsv(
  kids: { nickname: string; attempts: readonly Attempt[] }[],
  words: AnswerWords,
  style: CsvStyle,
): string {
  const lines = [csvLine(words.headers, style)];
  for (const kid of kids) {
    for (const a of [...kid.attempts].sort((x, y) => x.at.localeCompare(y.at))) {
      lines.push(
        csvLine(
          [
            kid.nickname,
            localTime(a.at),
            `${a.skill} ${words.skillName(a.skill)}`,
            a.problemKey,
            a.response,
            a.correct ? words.yes : words.no,
            Math.round(a.latencyMs / 100) / 10,
            words.support(a.support),
            a.hints,
            a.flaggedHard ? words.yes : words.no,
          ],
          style,
        ),
      );
    }
  }
  return csvText(lines);
}

export interface SkillWords {
  headers: [
    kid: string,
    skill: string,
    year: string,
    stars: string,
    answers: string,
    accuracy: string,
    status: string,
    why: string,
  ];
  skillName(id: string): string;
  status(s: SkillRow['status']): string;
  concern(c: SkillRow['concerns'][number]): string;
}

export function skillsCsv(
  kids: { nickname: string; rows: readonly SkillRow[] }[],
  words: SkillWords,
  style: CsvStyle,
): string {
  const lines = [csvLine(words.headers, style)];
  for (const kid of kids) {
    for (const r of kid.rows) {
      lines.push(
        csvLine(
          [
            kid.nickname,
            `${r.skill} ${words.skillName(r.skill)}`,
            r.course,
            r.best,
            r.attempts,
            r.accuracy === null ? null : Math.round(r.accuracy * 100),
            words.status(r.status),
            r.concerns.map(words.concern).join(' · '),
          ],
          style,
        ),
      );
    }
  }
  return csvText(lines);
}
