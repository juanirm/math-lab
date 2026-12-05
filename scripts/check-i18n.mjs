#!/usr/bin/env node
// Fails when es-ES and en don't have exactly the same namespaces, keys and
// {{placeholders}} (ARCHITECTURE §7). Spanish is the source of truth.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../src/i18n/', import.meta.url).pathname;
const langs = ['es', 'en'];
const problems = [];

const flatten = (obj, prefix = '') =>
  Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? flatten(v, `${prefix}${k}.`) : [[`${prefix}${k}`, v]],
  );
const placeholders = (s) =>
  [...String(s).matchAll(/\{\{\s*(\w+)[^}]*\}\}/g)].map((m) => m[1]).sort();

const files = Object.fromEntries(
  langs.map((l) => [
    l,
    readdirSync(join(root, l))
      .filter((f) => f.endsWith('.json'))
      .sort(),
  ]),
);
const allNs = [...new Set(langs.flatMap((l) => files[l]))];

for (const ns of allNs) {
  const dicts = {};
  for (const l of langs) {
    if (!files[l].includes(ns)) {
      problems.push(`${l}: missing namespace ${ns}`);
      continue;
    }
    dicts[l] = new Map(flatten(JSON.parse(readFileSync(join(root, l, ns), 'utf8'))));
  }
  const [a, b] = langs;
  if (!dicts[a] || !dicts[b]) continue;
  for (const [x, y] of [
    [a, b],
    [b, a],
  ]) {
    for (const key of dicts[x].keys()) {
      if (!dicts[y].has(key)) problems.push(`${y}/${ns}: missing key "${key}" (present in ${x})`);
    }
  }
  for (const [key, value] of dicts[a]) {
    if (!dicts[b].has(key)) continue;
    const pa = placeholders(value).join(',');
    const pb = placeholders(dicts[b].get(key)).join(',');
    if (pa !== pb) problems.push(`${ns}: "${key}" placeholders differ: es {${pa}} vs en {${pb}}`);
    for (const l of langs) {
      if (String(dicts[l].get(key)).trim() === '') problems.push(`${l}/${ns}: "${key}" is empty`);
    }
  }
}

if (problems.length) {
  console.error(`i18n check failed (${problems.length}):\n  ` + problems.join('\n  '));
  process.exit(1);
}
console.log(`i18n OK: ${allNs.length} namespaces, ${langs.join(' + ')} in sync.`);
