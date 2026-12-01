import { EconomyError } from './progress.js';
import { INVENTORY_CAP } from './catalog.js';
import { generateLevel } from './generator.js';
import { createRandom } from '../lib/random.js';
import { DIFFICULTY, LEVEL_SCHEMA_VERSION } from './constants.js';

/*
 * The December lantern village, a winter countdown to the New Year: a snowy hill with a little house for every day
 * of December under a clock tower. Each day a tiny light puzzle lights that house's lantern, its window glows, the
 * clock ticks toward midnight and a gift comes out. A missed day just waits (any day up to
 * today can be opened), so there is no pressure. Mirrors supabase/advent.sql (a test checks the gifts).
 */

export const ADVENT_MONTH = 12;
export const ADVENT_DAYS = 31;

/** Winter pieces from the Winter Wonderland collection (themes.js): a house that holds one shows it in its window. */
const item = (type, id) => ({ type, id });

/** The gift of each day (index 0 = 1 December). An item already owned becomes `ownedSparks` instead. */
export const ADVENT_GIFTS = [
  { sparks: 15 },
  { sparks: 15, helper: 'hint' },
  { sparks: 20 },
  { sparks: 15, helper: 'lens' },
  { sparks: 20 },
  { sparks: 15, item: item('outfit', 'earmuffs') },
  { sparks: 40, isBig: true },
  { sparks: 20, helper: 'spareMoves' },
  { sparks: 20 },
  { sparks: 20, helper: 'hint' },
  { sparks: 25 },
  { sparks: 15, item: item('outfit', 'snowScarf') },
  { sparks: 25, helper: 'steadyHand' },
  { sparks: 50, isBig: true },
  { sparks: 25 },
  { sparks: 20, helper: 'lens' },
  { sparks: 25 },
  { sparks: 20, item: item('decor', 'snowman') },
  { sparks: 25, helper: 'autoturn' },
  { sparks: 30 },
  { sparks: 60, isBig: true },
  { sparks: 25, helper: 'headStart' },
  { sparks: 30 },
  { sparks: 20, item: item('decor', 'iceLantern') },
  { sparks: 30, helper: 'spareMoves' },
  { sparks: 30 },
  { sparks: 30, helper: 'hint' },
  { sparks: 35 },
  { sparks: 30, helper: 'lens' },
  { sparks: 40 },
  { sparks: 100, diamonds: 1, items: [item('outfit', 'iceCrown'), item('decor', 'snowCabin')], isBig: true, isLast: true },
];

/** What an item already owned turns into. */
export const OWNED_ITEM_SPARKS = 40;
/** The last day's diamond is for accounts; guests get sparks instead. */
export const GUEST_DIAMOND_SPARKS = 40;

/** { year, day } when this YYYY-MM-DD key is in December, else null. */
export function adventDateOf(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  return month === ADVENT_MONTH ? { year, day } : null;
}

/** This December's opened days (a new December starts empty). */
export const openedAdventDays = (progress, year) => (progress.advent?.year === year ? progress.advent.opened : []);

/** Can this day be opened today? Any day up to today that isn't opened yet. */
export function isAdventDayReady(progress, day, dateKey) {
  const today = adventDateOf(dateKey);
  return Boolean(today) && day >= 1 && day <= today.day && !openedAdventDays(progress, today.year).includes(day);
}

/** Days waiting to be opened today. */
export function readyAdventDays(progress, dateKey) {
  const today = adventDateOf(dateKey);
  if (!today) return [];
  const opened = openedAdventDays(progress, today.year);
  return Array.from({ length: today.day }, (_, i) => i + 1).filter((day) => !opened.includes(day));
}

const ownsItem = (progress, thing) => (thing.type === 'outfit' ? progress.pal.accessories : progress.grove.items).includes(thing.id);

/** The day's gift for this player: items they already own become sparks, the diamond is for accounts. */
export function adventGiftFor(progress, day, isSignedIn) {
  const { sparks, helper = null, diamonds = 0, isBig = false, isLast = false, ...rest } = ADVENT_GIFTS[day - 1];
  const things = rest.items ?? (rest.item ? [rest.item] : []);
  const items = things.filter((thing) => !ownsItem(progress, thing));
  let total = sparks + (things.length - items.length) * OWNED_ITEM_SPARKS;
  if (diamonds && !isSignedIn) total += GUEST_DIAMOND_SPARKS;
  return { sparks: total, helper, diamonds: isSignedIn ? diamonds : 0, items, isBig, isLast };
}

/** Opens a day on this device (guests). @returns { progress, gift } @throws EconomyError */
export function claimAdventDayLocally(progress, day, dateKey) {
  if (!isAdventDayReady(progress, day, dateKey)) throw new EconomyError('That house isn’t ready yet.');
  const { year } = adventDateOf(dateKey);
  const gift = adventGiftFor(progress, day, false);
  let { sparks, helper } = gift;
  const helpers = { ...progress.helpers };
  if (helper && (helpers[helper] ?? 0) >= INVENTORY_CAP) [sparks, helper] = [sparks + 10, null];
  else if (helper) helpers[helper] = (helpers[helper] ?? 0) + 1;
  const outfits = gift.items.filter((thing) => thing.type === 'outfit').map((thing) => thing.id);
  const decor = gift.items.filter((thing) => thing.type === 'decor').map((thing) => thing.id);
  const next = {
    ...progress,
    sparks: progress.sparks + sparks,
    helpers,
    pal: { ...progress.pal, accessories: [...progress.pal.accessories, ...outfits] },
    grove: { ...progress.grove, items: [...progress.grove.items, ...decor] },
    advent: { year, opened: [...openedAdventDays(progress, year), day] },
  };
  return { progress: next, gift: { ...gift, sparks, helper } };
}

// ---------------------------------------------------------------------------
// The tiny puzzle that lights each house: a small board, a couple of taps, the same for everyone that day.
// ---------------------------------------------------------------------------

const DAY_PRESET = { width: 5, height: 5, turns: [2, 3], decoys: 1, walls: 1, minPar: 2, maxPar: 3, maxTurnable: 5 };
const BIG_PRESET = { width: 6, height: 6, turns: [2, 3], splits: 1, decoys: 2, walls: 1, minPar: 3, maxPar: 4, maxTurnable: 7 };
const cache = new Map();

/** The puzzle for a December day (generated once from the day, so every player gets the same one). */
export function adventLevelFor(year, day) {
  const id = `advent-${year}-${String(day).padStart(2, '0')}`;
  if (!cache.has(id)) cache.set(id, generateAdventLevel(id, ADVENT_GIFTS[day - 1]?.isBig ? BIG_PRESET : DAY_PRESET));
  return cache.get(id);
}

function generateAdventLevel(id, preset) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const minPar = Math.max(1, preset.minPar - Math.floor(attempt / 10));
    const level = generateLevel({ ...preset, minPar }, createRandom(`${id}-${attempt}`), 80);
    if (level && level.par <= preset.maxPar) return { ...level, id, version: LEVEL_SCHEMA_VERSION, name: 'Lantern', difficulty: DIFFICULTY.NORMAL };
  }
  return null;
}
