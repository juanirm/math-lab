/**
 * Core domain types (ARCHITECTURE §4). core/ is pure TypeScript: no React, no
 * DOM, no Node. tsconfig.core.json and ESLint enforce this.
 */

/** CPA support levels (LEARNING §3). */
export type SupportLevel = 'objects' | 'picture' | 'numbers';
export const SUPPORT_LEVELS: readonly SupportLevel[] = ['objects', 'picture', 'numbers'];

/** Seeds are short strings, e.g. "k7p2x9" (ARCHITECTURE §4.1). */
export type Seed = string;
