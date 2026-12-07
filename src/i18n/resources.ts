import esCommon from './es/common.json';
import esProfiles from './es/profiles.json';
import esParent from './es/parent.json';
import enCommon from './en/common.json';
import enProfiles from './en/profiles.json';
import enParent from './en/parent.json';
import esGames from './es/games.json';
import enGames from './en/games.json';
import esStrategies from './es/strategies.json';
import enStrategies from './en/strategies.json';
import esWorld from './es/world.json';
import enWorld from './en/world.json';
import esHomework from './es/homework.json';
import enHomework from './en/homework.json';
import esCollection from './es/collection.json';
import enCollection from './en/collection.json';
import esGuide from './es/guide.json';
import enGuide from './en/guide.json';
import esIntros from './es/intros.json';
import enIntros from './en/intros.json';

/** Spanish is the source of truth; scripts/check-i18n.mjs keeps English in sync. */
export const es = {
  common: esCommon,
  profiles: esProfiles,
  parent: esParent,
  games: esGames,
  strategies: esStrategies,
  world: esWorld,
  homework: esHomework,
  collection: esCollection,
  guide: esGuide,
  intros: esIntros,
};
export const en: typeof es = {
  common: enCommon,
  profiles: enProfiles,
  parent: enParent,
  games: enGames,
  strategies: enStrategies,
  world: enWorld,
  homework: enHomework,
  collection: enCollection,
  guide: enGuide,
  intros: enIntros,
};

export const resources = { 'es-ES': es, en } as const;
export const namespaces = Object.keys(es) as (keyof typeof es)[];
