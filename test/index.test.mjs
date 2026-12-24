import test from 'node:test';
import assert from 'node:assert/strict';
import {
  arrivals,
  simulateGates as sim,
  requiredGates as min,
} from '../dist/index.js';
const plan = { visitors: 10, serviceSec: 5, windowSec: 0 };
const rows = arrivals(plan);
test('simultaneous arrivals', () => {
  const r = sim(rows, 2);
  assert.equal(r.peakQueue, 8);
  assert.equal(r.finishSec, 25);
  assert.equal(r.meanWaitSec, 10);
  assert.equal(r.maxWaitSec, 20);
});
test('seeded arrival shape', () => {
  for (const profile of ['early', 'uniform']) {
    const p = { ...plan, windowSec: 100, profile };
    assert.deepEqual(arrivals(p), arrivals(p));
    assert.notDeepEqual(arrivals(p), arrivals({ ...p, seed: 2 }));
  }
});
test('nearest rank', () => {
  const r = sim(arrivals({ ...plan, visitors: 20 }), 1);
  assert.equal(r.p95WaitSec, 90);
  assert.equal(r.maxWaitSec, 95);
});
test('cap and exact target', () => {
  assert.equal(min(rows, 0), 10);
  assert.equal(min(rows, 5, 'max', 4), null);
  assert.equal(min(rows, 5, 'max', 5), 5);
});
test('empty arrivals', () => {
  assert.equal(min([], 0), 0);
  assert.equal(sim([], 4).p95WaitSec, 0);
});
test('sorted by arrival', () =>
  assert.equal(
    sim([{ arrivalSec: 10, serviceSec: 1 }, rows[0]], 1).visits[0].index,
    1,
  ));
test('invalid service', () =>
  assert.throws(() => arrivals({ ...plan, serviceSec: 0 })));
test('invalid lanes', () => assert.throws(() => sim(rows, 0)));
test('heap and binary search match linear reference', () => {
  for (let seed = 0; seed < 60; seed++) {
    const v = arrivals({
      ...plan,
      visitors: 30,
      windowSec: 100,
      profile: 'early',
      seed,
    })
      .map((x, i) => ({ ...x, serviceSec: ((i * 17 + seed) % 23) + 1 }))
      .sort((a, b) => a.arrivalSec - b.arrivalSec);
    let expected = null;
    for (let count = 1; count <= 30; count++) {
      const free = Array(count).fill(0);
      const waits = v.map((x) => {
        const g = free.indexOf(Math.min(...free));
        const start = Math.max(x.arrivalSec, free[g]);
        free[g] = start + x.serviceSec;
        return start - x.arrivalSec;
      });
      const r = sim(v, count);
      assert.deepEqual(
        r.visits.map((x) => x.waitSec),
        waits,
      );
      if (expected === null && Math.max(...waits) <= 10) expected = count;
    }
    assert.equal(min(v, 10, 'max'), expected);
  }
});
