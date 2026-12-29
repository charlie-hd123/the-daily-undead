import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { bloodTiesCatalogue as current } from '../js/blood-ties-catalogue.js';
import { bloodTiesCatalogue as previous } from '../js/blood-ties-catalogue-v5.js';
import { buildDailyBloodTiesPuzzle } from '../js/blood-ties-core.js';
import { buildDailyBloodTiesPuzzle as workerPuzzle } from '../worker/src/blood-ties-puzzles.js';
import { workerBloodTiesCatalogue } from '../worker/src/generated-blood-ties-catalog.js';

test('the DG-5 correction changes only its Electrical Wonder Weapons membership', () => {
  const correctionBytes = readFileSync(new URL('../data/blood-ties-corrections/2026-12-29-remove-dg5.json', import.meta.url));
  const correction = JSON.parse(correctionBytes);
  assert.equal(current.sourceSha256, createHash('sha256').update(correctionBytes).digest('hex'));
  assert.equal(correction.previousSourceSha256, previous.sourceSha256);
  assert.equal(current.version, 6);
  assert.equal(current.effectiveDate, '2026-12-30');
  const expected = structuredClone(previous.connections);
  const electrical = expected.find(g => g.id === '0036');
  assert.ok(electrical.tiles.includes('Ragnarok DG-5'));
  electrical.tiles = electrical.tiles.filter(tile => tile !== 'Ragnarok DG-5');
  assert.deepEqual(current.connections, expected);
});

test('all issued dates through 29 December retain their exact boards and identities', () => {
  const baselines = JSON.parse(readFileSync(new URL('./fixtures/blood-ties-issued-through-2026-12-29.json', import.meta.url)));
  for (const production of [false, true]) {
    const baseline = baselines[production ? 'production' : 'staging'];
    const hash = createHash('sha256');
    let count = 0;
    for (let time = Date.parse(baseline.from); time <= Date.parse(baseline.through); time += 86400000) {
      const date = new Date(time).toISOString().slice(0, 10);
      const puzzle = buildDailyBloodTiesPuzzle(date, { production });
      assert.deepEqual(workerPuzzle(date, { production }), puzzle);
      hash.update(JSON.stringify(puzzle));
      count++;
    }
    assert.equal(count, baseline.count);
    assert.equal(hash.digest('hex'), baseline.sha256);
  }
});

test('every future compiled electrical group excludes DG-5 in live and staging', () => {
  for (const production of [false, true]) {
    const first = workerPuzzle('2026-12-30', { production });
    assert.equal(first.contentVersion, 6);
    let electricalDays = 0;
    const schedule = workerBloodTiesCatalogue.schedules[production ? 'production' : 'staging'];
    for (const [key, version, ids] of schedule) {
      if (key.slice(0, 10) < '2026-12-30') continue;
      assert.equal(version, 6);
      for (const id of ids) {
        const group = workerBloodTiesCatalogue.groups[id];
        if (group.id !== '0036') continue;
        electricalDays++;
        assert.equal(group.answers.includes('Ragnarok DG-5'), false, key);
        assert.equal(group.eligibleTiles.includes('Ragnarok DG-5'), false, key);
      }
    }
    assert.ok(electricalDays > 0, 'The corrected category must still appear in future rounds.');
  }
});
