import esCommon from './es/common.json';
import esProfiles from './es/profiles.json';
import esParent from './es/parent.json';
import enCommon from './en/common.json';
import enProfiles from './en/profiles.json';
import enParent from './en/parent.json';

/** Spanish is the source of truth; scripts/check-i18n.mjs keeps English in sync. */
export const es = { common: esCommon, profiles: esProfiles, parent: esParent };
export const en: typeof es = { common: enCommon, profiles: enProfiles, parent: enParent };

export const resources = { 'es-ES': es, en } as const;
export const namespaces = Object.keys(es) as (keyof typeof es)[];
