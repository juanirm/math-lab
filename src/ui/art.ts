/**
 * Placeholder art (ARCHITECTURE §12: emoji first, art packs later).
 * Ids are stored in profiles; the emoji can change without a migration.
 */
export const AVATARS = {
  fox: '🦊',
  owl: '🦉',
  turtle: '🐢',
  octopus: '🐙',
  cat: '🐱',
  dog: '🐶',
  panda: '🐼',
  frog: '🐸',
  lion: '🦁',
  unicorn: '🦄',
  dino: '🦖',
  penguin: '🐧',
} as const;
export type AvatarId = keyof typeof AVATARS;
export const AVATAR_IDS = Object.keys(AVATARS) as AvatarId[];
export const isAvatarId = (x: string): x is AvatarId => x in AVATARS;
export const avatarEmoji = (id: string) => (isAvatarId(id) ? AVATARS[id] : '🙂');

/** Tile background per avatar, so each kid's tile looks different (shape + animal, not colour alone). */
export const avatarTile = (id: string) =>
  `var(--tile-${(AVATAR_IDS.indexOf(id as AvatarId) % 6) + 1})`;

/** The 9 pictures of the picture password: distinct shapes, readable without colour. */
export const PICTURES = {
  apple: '🍎',
  rocket: '🚀',
  star: '⭐',
  fish: '🐟',
  flower: '🌻',
  bike: '🚲',
  balloon: '🎈',
  icecream: '🍦',
  moon: '🌙',
} as const;
export type PictureId = keyof typeof PICTURES;
export const PICTURE_IDS = Object.keys(PICTURES) as PictureId[];
export const PICTURE_PASSWORD_LENGTH = 3;
