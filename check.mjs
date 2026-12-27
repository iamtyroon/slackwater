// Run before leaving town: node check.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as C from './clock.js';
import * as T from './town.js';

const beacons = T.things.filter(t => /light\s*-?house|beacon/i.test(`${t.id} ${t.name}`));
assert.equal(beacons.length, 1, 'Bylaw 1. There is one lighthouse. You know what you did.');

for (const t of T.things) {
  assert.ok(t.note, `${t.id} needs a note`);
  assert.ok(t.art.every(r => r.length === t.art[0].length), `${t.id} has ragged rows`);
  assert.ok(t.x >= 0 && t.y >= 0 && t.x + t.art[0].length <= T.COLS && t.y + t.art.length <= T.ROWS, `${t.id} is out of town`);
}
for (const art of [T.boatArt, T.traderArt]) assert.ok(art.every(r => r.length === art[0].length), 'ragged boat');

const dates = [...readFileSync(new URL('index.html', import.meta.url), 'utf8').matchAll(/<time datetime="([\d-]+)"/g)].map(m => m[1]);
assert.ok(dates.length && dates.every((d, i) => !i || d <= dates[i - 1]), 'logbook must run newest first');

for (const s of Object.values(T.catSpots)) assert.ok(s.x >= 0 && s.x + 3 <= T.COLS && s.y >= 0 && s.y < T.ROWS, 'the cat has left town');

// Every minute of a month: the town always has something sane to say.
let turns = 0, was = false;
for (let m = 0; m < 30 * 1440; m++) {
  const d = new Date(2026, 11, 24, 0, m), h = C.hourOf(d), t = C.tide(d), b = C.boat(h), k = C.baker(h);
  assert.ok(Math.abs(t.level) <= 1 && b.away >= 0 && b.away <= 1 && (k === null || (k >= 0 && k <= 1)));
  for (const sky of ['clear', 'rain']) assert.ok(T.catSpots[C.cat(h, sky)] || k !== null, 'the cat is following nobody');
  assert.doesNotMatch(C.sentence(d), /undefined|NaN/);
  if (t.slack && !was) turns++;
  was = t.slack;
}
assert.ok(turns > 112 && turns < 120, `tide turned ${turns} times in 30 days`);
assert.ok(C.moonName(C.moonPhase(new Date('2026-12-24T12:00Z'))) === 'full moon');
console.log(`All well. ${T.things.length} things standing, ${dates.length} logbook entries, one lighthouse.`);
