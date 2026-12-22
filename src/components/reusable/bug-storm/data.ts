// What can be tuned in BugStorm: the bugs, the waves and how strong each spell gets. Its words are in BugStorm.astro.
import type { BugType } from './bugs.ts';

/** Sizes in the game's units, with the cat at 0,0: how close a bug must come to hurt, and the ring the aim moves on. */
export const CORE = 78, RING = 124;
export const HEARTS = 5;
/** Bugs to fix before the big blast is ready. */
export const CHARGE = 14;
/** Seconds between two bolts. */
export const FIRE = 0.183;

/** r: size it's hit at, hp: hits it takes, v: units a second, size: half its picture, big: how large a leak grows. */
export const BUGS: Record<BugType, { r: number; hp: number; v: number; pts: number; size: number; big?: number }> = {
  typo: { r: 16, hp: 1, v: 82, pts: 10, size: 30 },
  beetle: { r: 29, hp: 4, v: 46, pts: 30, size: 52 },
  wasp: { r: 19, hp: 1, v: 118, pts: 20, size: 44 },
  leak: { r: 18, hp: 3, v: 38, pts: 40, size: 60, big: 44 },
  moth: { r: 21, hp: 2, v: 62, pts: 40, size: 46 },
  boss: { r: 74, hp: 44, v: 0, pts: 300, size: 134 },
};
/** The boss comes back twice: what's on its shell, its hits and its size each time. */
export const BOSS = [
  { version: 'v1.0', hp: 44, scale: 1 },
  { version: 'v1.1', hp: 38, scale: 0.84 },
  { version: 'v2.0', hp: 38, scale: 0.7 },
];

/** Where a group comes from: any side, side by side in an arc, or two opposite sides at once. */
type From = 'any' | 'arc' | 'both';
/** Second it starts, what, how many, seconds between two of them, and from where. */
type Group = readonly [at: number, type: BugType, count: number, gap: number, from: From];
/** `meet`: the bugs shown on the wave's banner. */
export const WAVES: { meet: BugType[]; groups: Group[] }[] = [
  { meet: ['typo'], groups: [
    [0.3, 'typo', 3, 0.9, 'any'], [4, 'typo', 4, 0.5, 'any'], [7.5, 'typo', 5, 0.12, 'arc'], [11, 'typo', 6, 0.35, 'any'],
  ] },
  { meet: ['beetle'], groups: [
    [0.3, 'beetle', 1, 0, 'any'], [3, 'typo', 6, 0.13, 'arc'], [5.5, 'beetle', 2, 0.2, 'both'], [8, 'typo', 8, 0.3, 'any'],
    [11, 'beetle', 4, 0.8, 'any'], [14, 'typo', 8, 0.11, 'arc'], [16, 'beetle', 2, 0.2, 'both'],
  ] },
  { meet: ['wasp'], groups: [
    [0.3, 'wasp', 2, 0.15, 'both'], [2.5, 'typo', 7, 0.11, 'arc'], [4.5, 'wasp', 5, 0.35, 'both'], [7.5, 'beetle', 4, 0.5, 'any'],
    [10, 'wasp', 7, 0.25, 'any'], [13, 'typo', 10, 0.09, 'arc'], [15, 'wasp', 8, 0.2, 'both'], [17.5, 'beetle', 3, 0.3, 'any'],
  ] },
  { meet: ['leak', 'moth'], groups: [
    [0.3, 'leak', 2, 0.4, 'both'], [3.5, 'moth', 2, 0.4, 'both'], [6, 'typo', 9, 0.11, 'arc'], [8, 'leak', 3, 0.5, 'any'],
    [10.5, 'moth', 5, 0.4, 'any'], [13, 'beetle', 4, 0.4, 'any'], [15.5, 'wasp', 8, 0.2, 'both'], [18, 'leak', 4, 0.5, 'any'],
    [19.5, 'moth', 3, 0.4, 'any'], [21.5, 'typo', 12, 0.09, 'arc'],
  ] },
  { meet: ['boss'], groups: [[0.6, 'boss', 1, 0, 'any']] },
];

/** The spells to pick from and how many times each can be picked. `hotfix` gives hearts back and is never kept. */
export const SPELLS = { guard: 3, async: 2, review: 2, tests: 3, trace: 2, chain: 2, power: 2 };
export type Spell = keyof typeof SPELLS;
