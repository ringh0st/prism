import { ADVENT_DAYS } from '../../game/advent.js';

/*
 * Where everything stands on the village hill (an SVG 360 wide): the houses wind up the hill along a snaking path,
 * day 1 at the bottom left, four to a row, and the clock tower stands at the top.
 */
export const VILLAGE_WIDTH = 360;
const PER_ROW = 4;
const ROW_GAP = 118;
const BOTTOM = 60;
const COLUMNS = [62, 144, 226, 308];
const ROWS = Math.ceil(ADVENT_DAYS / PER_ROW);
/** The clock tower's base, and the middle of its clock face (where the light flies out from). */
export const TOWER = { x: 180, y: 300 };
export const CLOCK = { x: 180, y: 168 };
export const VILLAGE_HEIGHT = 300 + ROWS * ROW_GAP + BOTTOM;

/** The ground spot of each day's house: { day, x, y } (y is where the house stands). */
export const HOUSES = Array.from({ length: ADVENT_DAYS }, (_, i) => {
  const row = Math.floor(i / PER_ROW);
  const column = row % 2 === 0 ? i % PER_ROW : PER_ROW - 1 - (i % PER_ROW);
  // A small sway so the rows read as a path, not a grid.
  const sway = [0, -10, 6, -4][(i * 7) % 4];
  return { day: i + 1, x: COLUMNS[column], y: VILLAGE_HEIGHT - BOTTOM - row * ROW_GAP + sway };
});

/** The path the garland follows: through every house, then up to the tower. */
export const PATH_POINTS = [...HOUSES.map(({ x, y }) => ({ x, y: y - 6 })), { x: TOWER.x, y: TOWER.y + 10 }];

/** House looks take turns: wall, roof and trim. Warm colors only (no blue or purple). */
export const HOUSE_LOOKS = [
  { wall: '#F2B38E', roof: '#A8553F', trim: '#FFF4E6' },
  { wall: '#9CC9A8', roof: '#3F7A5C', trim: '#FFF4E6' },
  { wall: '#EFCB7E', roof: '#8A5A3B', trim: '#FFF4E6' },
  { wall: '#E39A7E', roof: '#6E3F33', trim: '#FFF4E6' },
  { wall: '#D9B99A', roof: '#5F4636', trim: '#FFF4E6' },
];
