// Reproducible campaigns with varied aim, hesitations and retries at every step.
import assert from 'node:assert/strict';
import '../game/engine.js';
const E = globalThis.KomaEngine;
let seed = 27821;
const random = (n) => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((n * seed) / 4294967296);
};
let wins = 0,
  launches = 0,
  retries = 0,
  landings = 0;
for (let loop = 1; loop <= 100; loop++) {
  for (const level of E.levels) {
    const s = E.create(level.num);
    let progress = 0;
    while (s.mode !== 'won') {
      const checkpoint = s.checkpoint;
      const label = 'Campaign ' + loop + ', level ' + level.num + ', step ' + checkpoint;
      for (let attempt = 0; attempt < 3; attempt++) {
        const wait = random(600);
        for (let j = 0; j < wait; j++) E.step(s);
        assert.equal(s.mode, 'rest', label);
        const pull = attempt === 0 ? [-random(212) - 1, 15 + random(201)] : E.hint(s);
        if (attempt === 1) {
          pull[0] += random(43) - 21;
          pull[1] += random(43) - 21;
        }
        const mask = s.mask;
        const predicted = E.preview(s, ...pull);
        assert(E.launch(s, ...pull), label);
        launches++;
        let duration = 0;
        while (s.mode === 'flight') {
          E.step(s);
          assert(++duration < 500, label + ' flight stuck');
        }
        assert.equal(predicted.ticks, duration, label);
        assert.equal(predicted.mask, s.mask, label);
        if (s.mode === 'miss') {
          retries++;
          assert.equal(predicted.type, 'miss', label);
          assert.equal(s.mask, mask, label);
          for (let j = 0; j < 48; j++) E.step(s);
          assert.equal(s.mode, 'rest', label);
          assert.equal(s.checkpoint, checkpoint, label);
          assert.deepEqual([s.x, s.y], E.place(level, checkpoint, s.time), label);
          continue;
        }
        progress++;
        assert.equal(predicted.index, progress, label);
        if (s.mode === 'won') {
          assert.equal(checkpoint, level.points.length - 2, label);
          wins++;
        } else {
          assert.equal(s.checkpoint, checkpoint + 1, label);
          landings++;
        }
        break;
      }
      assert.equal(progress, checkpoint + 1, label + ' could not recover with Hint');
    }
    assert.equal(progress, level.points.length - 1);
  }
}
assert.equal(wins, 2500);
assert.equal(landings, 5500);
assert.equal(launches, landings + wins + retries);
console.log({ campaigns: 100, wins, launches, landings, retries });
