import type { KidAssignment } from '../../storage';

/** Problems (and game rounds) a kid has done so far in one homework. */
export const doneItems = (k: KidAssignment) =>
  k.progress.results.reduce((n, r) => n + r.total, 0) +
  (k.progress.finishedAt ? 0 : k.progress.item);
