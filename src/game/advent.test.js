import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ADVENT_DAYS,
  ADVENT_GIFTS,
  adventGiftFor,
  adventLevelFor,
  claimAdventDayLocally,
  isAdventDayReady,
  readyAdventDays,
} from './advent.js';
import { analyzeLevel } from './solver.js';
import { createEmptyProgress, EconomyError } from './progress.js';
import { themeItemById } from './themes.js';

test('the village gifts match advent.sql, and every winter piece exists', () => {
  const sql = readFileSync(new URL('../../supabase/advent.sql', import.meta.url), 'utf8');
  assert.equal(ADVENT_GIFTS.length, ADVENT_DAYS);
  ADVENT_GIFTS.forEach((gift, i) => {
    const row = sql.match(new RegExp(`when ${i + 1} then '([^']+)'::jsonb`));
    assert.ok(row, `day ${i + 1} is in advent.sql`);
    const server = JSON.parse(row[1]);
    const items = (gift.items ?? (gift.item ? [gift.item] : [])).map((item) => `${item.type}:${item.id}`);
    assert.equal(server.sparks, gift.sparks, `day ${i + 1} sparks`);
    assert.equal(server.helper, gift.helper, `day ${i + 1} helper`);
    assert.equal(server.diamonds, gift.diamonds, `day ${i + 1} diamonds`);
    assert.deepEqual(server.items ?? [], items, `day ${i + 1} items`);
    items.forEach((item) => assert.ok(themeItemById(item.split(':')[1]), `${item} is a real piece`));
  });
});

test('any December day up to today can be lit once, and owned pieces turn into sparks', () => {
  const progress = createEmptyProgress();
  assert.deepEqual(readyAdventDays(progress, '2026-11-30'), []);
  assert.deepEqual(readyAdventDays(progress, '2026-12-03'), [1, 2, 3]);
  assert.equal(isAdventDayReady(progress, 4, '2026-12-03'), false);

  const { progress: after, gift } = claimAdventDayLocally(progress, 2, '2026-12-03');
  assert.equal(gift.sparks, 15);
  assert.equal(after.helpers.hint, (progress.helpers.hint ?? 0) + 1);
  assert.deepEqual(readyAdventDays(after, '2026-12-03'), [1, 3]);
  assert.throws(() => claimAdventDayLocally(after, 2, '2026-12-03'), EconomyError);
  // A new December starts fresh.
  assert.deepEqual(readyAdventDays(after, '2027-12-02'), [1, 2]);

  const owned = { ...progress, pal: { ...progress.pal, accessories: ['earmuffs'] } };
  assert.equal(adventGiftFor(owned, 6, false).sparks, 15 + 40);
  assert.deepEqual(adventGiftFor(owned, 6, false).items, []);
  // The last day: a diamond for accounts, sparks for guests.
  assert.equal(adventGiftFor(progress, 31, true).diamonds, 1);
  assert.equal(adventGiftFor(progress, 31, false).diamonds, 0);
  assert.equal(adventGiftFor(progress, 31, false).sparks, 140);
});

test('every house has a tiny puzzle that can be solved in a few taps', () => {
  for (const year of [2026, 2027]) {
    for (let day = 1; day <= ADVENT_DAYS; day++) {
      const level = adventLevelFor(year, day);
      assert.ok(level, `${year}-12-${day} has a puzzle`);
      const { par } = analyzeLevel(level);
      assert.equal(par, level.par);
      assert.ok(par >= 1 && par <= 4, `${level.id} takes ${par} taps`);
    }
  }
});
