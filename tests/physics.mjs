// Pure engine checks. Run with node tests/physics.mjs from any directory.
import assert from 'node:assert/strict';
import '../game/engine.js';
const { levels, create, step, launch, preview, place, dt, minPull, maxPull, hint } =
  globalThis.KomaEngine;
assert.equal(dt, 1 / 120);
assert.equal(levels.length, 25);
assert.equal(new Set(levels.map((l) => l.name)).size, 25);
assert.equal(new Set(levels.map((l) => JSON.stringify(l.points))).size, 25);
assert.equal(levels.filter((l) => l.portals.length === 2).length, 9);
for (const invalid of [0, NaN, '1', null, -1, 2.5, 26])
  assert.throws(() => create(invalid), RangeError);
for (const [x, y] of [
  [0, 0],
  [0, minPull - 0.01],
  [null, 99],
  [32, NaN],
  [Infinity, Infinity],
]) {
  const play = create(1);
  assert(!launch(play, x, y));
  assert.deepEqual(play, create(1));
  assert.equal(preview(play, x, y).type, 'rest');
}
{
  const play = create(1),
    capped = create(1);
  assert(launch(play, -maxPull * 6, maxPull * 8));
  assert(launch(capped, -maxPull * 0.6, maxPull * 0.8));
  assert(Math.abs(play.vx - capped.vx) < 1e-9);
  assert(Math.abs(play.vy - capped.vy) < 1e-9);
  assert(play.vx > 0 && play.vy < 0);
  assert(!launch(play, -60, 108), 'Cannot alter flight after releasing.');
}

// These pulls used to bypass one or more lanterns, including a one-jump win.
for (const [num, checkpoint, dx, dy] of [
  [1, 1, -120, 120],
  [2, 0, -105, 135],
  [7, 0, -135, 105],
  [10, 0, -100, 135],
  [16, 0, -85, 150],
  [25, 1, -70, 150],
]) {
  const s = create(num);
  s.checkpoint = checkpoint;
  s.mask = checkpoint ? 1 : 0;
  step(s);
  const mask = s.mask;
  const label = 'Level ' + num + ', checkpoint ' + checkpoint;
  const p = preview(s, dx, dy);
  assert.equal(p.type, 'miss', label + ' must not show a safe shortcut');
  assert.equal(p.overshoot, true, label);
  assert(launch(s, dx, dy));
  const events = [];
  for (let i = 0; i < p.ticks; i++) events.push(...step(s));
  assert.equal(s.mode, 'miss', label);
  assert(!events.some((e) => e.type === 'land' || e.type === 'win'), label);
  assert.equal(s.mask, mask, label);
  assert.equal(s.checkpoint, checkpoint, label);
  assert(s.x < s.level.points[checkpoint + 2][0], label);
  for (let i = 0; i < 48; i++) step(s);
  assert.equal(s.mode, 'rest', label);
  assert.deepEqual([s.x, s.y], place(s.level, checkpoint, s.time), label);
  assert.equal(preview(s, ...hint(s)).index, checkpoint + 1, label);
}

// Koma touches the top just before crossing the right edge in the same tick.
{
  const s = create(1);
  const p = preview(s, -84, 149);
  assert.equal(p.type, 'land');
  assert.equal(p.index, 1);
  assert(launch(s, -84, 149));
  for (let i = 0; i < p.ticks; i++) step(s);
  assert.equal(s.checkpoint, 1);
  assert.equal(s.misses, 0);
}

// At a mirror's lip the arc can enter or leave its opening within one tick.
// The guide and the real flight must use contact at the mirror's plane.
for (const [num, checkpoint, dx, dy, outcome, mask] of [
  [16, 0, -68, 72, 'land', 1],
  [17, 2, -51, 80, 'win', 4],
  [16, 0, -27, 168, 'miss', 0],
  [17, 2, -27, 163, 'miss', 0],
]) {
  const s = create(num);
  s.checkpoint = checkpoint;
  step(s);
  const p = preview(s, dx, dy);
  const label = 'Mirror edge in level ' + num + ' at ' + [dx, dy];
  assert.equal(p.type, outcome, label);
  assert.equal(p.mask, mask, label);
  assert(launch(s, dx, dy));
  const events = [];
  for (let i = 0; i < p.ticks; i++) events.push(...step(s));
  assert.equal(events.at(-1).type, outcome, label);
  assert.equal(s.mask, mask, label);
  const crossings = events.filter((e) => e.type === 'portal');
  assert.equal(crossings.length, outcome === 'miss' ? 0 : 1, label);
  const gap = p.points.indexOf(null);
  assert.equal(gap >= 0, crossings.length === 1, label);
  if (crossings.length) {
    const [[ax, ay], [bx, by]] = s.level.portals;
    const { inX, inY, x, y } = crossings[0];
    assert.deepEqual([inX, x], [ax, bx], label);
    assert(Math.abs(inY - ay) <= 108, label);
    assert(Math.abs((inY - ay) - (y - by)) < 1e-7, label);
    assert.deepEqual(p.points[gap - 1], [inX, inY], label);
    assert.deepEqual(p.points[gap + 1], [x, y], label);
  }
}

let skipChecks = 0;
for (const level of levels) {
  for (let i = 0; i < level.points.length - 2; i++) {
    const s = create(level.num);
    s.checkpoint = i;
    step(s);
    for (let dx = -40; dx >= -170; dx -= 5) {
      for (let dy = 15; dy <= 170; dy += 5) {
        const p = preview(s, dx, dy);
        assert(
          p.type === 'miss' || (p.type === 'land' && p.index === i + 1),
          'Skipped a lantern in level ' + level.num + ' at ' + [i, dx, dy],
        );
        skipChecks++;
      }
    }
  }
}
console.log('Verified lantern order for ' + skipChecks + ' forward jumps.');

// Every checkpoint must offer a valid next shot across the whole lantern
// movement cycle, including re-entry after a saved game is loaded.
let checks = 0,
  checkpoints = 0;
for (const level of levels) {
  const { num, tokens, points, world } = level;
  assert.equal(world, Math.floor((num - 1) / 5));
  assert.equal(tokens.length, 3);
  assert(points.length >= 4);
  for (let checkpoint = 0; checkpoint < points.length - 1; checkpoint++) {
    checkpoints++;
    for (let frame = 0; frame < 100; frame++) {
      const s = create(num);
      s.checkpoint = checkpoint;
      s.tick = frame * 12;
      s.mask = checkpoint ? 1 : 0;
      step(s);
      assert.deepEqual(place(level, checkpoint, s.time), [s.x, s.y]);
      assert.equal(s.mask, checkpoint ? 1 : 0);
      const before = { ...s };
      const pull = hint(s);
      const p = preview(s, ...pull);
      assert.deepEqual(s, before);
      assert.equal(
        p.index,
        checkpoint + 1,
        'Invalid hint in level ' + num + ' after ' + checkpoint + ' at tick ' + s.tick,
      );
      assert(p.ticks <= 420);
      assert(launch(s, ...pull));
      let events = [];
      for (let i = 0; i < p.ticks; i++) events.push(...step(s));
      assert.equal(events.at(-1).type, p.type);
      assert.equal(events.at(-1).index, p.index);
      assert.equal(s.mask, p.mask);
      assert.equal(
        p.points.includes(null),
        events.some((e) => e.type === 'portal'),
      );
      if (s.mode === 'won') {
        const hold = { ...s };
        assert(!launch(s, -50, 100));
        assert.deepEqual(step(s), []);
        assert.deepEqual(s, hold);
      }
      checks++;
    }
  }
}

// Sweep intentionally imperfect shots to exercise out-of-bounds, mirror,
// wind, hazard and rollback paths. The aim guide must never promise a
// landing that the same input and same instant do not deliver.
let misses = 0,
  rollbacks = 0,
  shots = 0;
for (const level of levels) {
  for (let i = 0; i < level.points.length - 1; i++) {
    for (let angle = 0; angle < 360; angle += 15) {
      for (const power of [minPull, 105, maxPull, 310]) {
        const s = create(level.num);
        s.checkpoint = i;
        s.tick = angle;
        s.mask = i ? 1 : 0;
        step(s);
        const original = s.mask;
        const dx = -power * Math.cos((angle * Math.PI) / 180);
        const dy = power * Math.sin((angle * Math.PI) / 180);
        const p = preview(s, dx, dy);
        if (!launch(s, dx, dy)) {
          assert.equal(p.type, 'rest');
          continue;
        }
        let collected = false;
        const start = s.tick;
        while (s.mode === 'flight') {
          if (step(s).some((e) => e.type === 'token')) collected = true;
          assert(s.tick - start < 500, 'Flight did not terminate.');
          assert([s.x, s.y, s.vx, s.vy].every(Number.isFinite));
        }
        assert.equal(p.ticks, s.tick - start);
        assert.equal(p.mask, s.mask);
        assert.equal(p.type, s.mode === 'won' ? 'win' : s.mode === 'rest' ? 'land' : 'miss');
        if (s.mode === 'rest') assert.equal(s.checkpoint, i + 1);
        if (s.mode === 'won') assert.equal(i, level.points.length - 2);
        if (s.mode === 'miss') {
          misses++;
          if (collected) rollbacks++;
          assert.equal(s.mask, original);
          assert(!launch(s, -76, 144));
          let events;
          for (let frame = 0; frame < 48; frame++) events = step(s);
          assert.equal(s.checkpoint, i);
          assert.equal(s.mode, 'rest');
          assert.equal(events.at(-1).type, 'respawn');
          assert.deepEqual([s.x, s.y], place(level, i, s.time));
          assert.equal(s.misses, 1);
        }
        shots++;
      }
    }
  }
}
assert(misses > 0 && rollbacks > 0);
console.log(
  'Verified ' +
    checkpoints +
    ' checkpoints, ' +
    checks +
    ' timed hints, ' +
    shots +
    ' test flights, ' +
    misses +
    ' retries and ' +
    rollbacks +
    ' blossom rollbacks.',
);
