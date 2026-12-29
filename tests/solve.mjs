// Search the same drag space that a human uses. No special launch API,
// teleport shortcuts, pre-unlocked levels, nor modifications to the game.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../game/engine.js';

const { levels, create, step, launch, preview, maxPull, place, dt } = globalThis.KomaEngine;
const fixtures = new URL('./solutions.json', import.meta.url);

// Search a modest grid, preferring shots that still work when released a
// fraction of a second earlier/later or a few pixels off the ideal drag.
function findShot(s) {
  const next = s.checkpoint + 1;
  const [targetX] = s.level.points[next];
  const flower = s.level.tokens.findIndex(([x]) => x > s.x && x < targetX);
  const expected = flower === -1 ? s.mask : s.mask | (1 << flower);
  const candidates = [];
  for (let dx = -132; dx <= -33; dx += 3) {
    for (let dy = 27; Math.hypot(dx, dy) <= maxPull; dy += 3) {
      const p = preview(s, dx, dy);
      if (p.index !== next || p.mask !== expected) continue;
      const aim = p.points.filter(Boolean);
      if (aim.some(([x, y]) => y < 140 || y > 746)) continue;
      const penetration = Math.abs(aim.at(-2)[0] - targetX);
      const dist =
        flower < 0
          ? 0
          : Math.min(
              ...aim.map(([x, y]) =>
                Math.hypot(x - s.level.tokens[flower][0], y - s.level.tokens[flower][1]),
              ),
            );
      const score = dist + penetration * 0.25 + Math.abs(p.ticks - 117) * 0.12;
      candidates.push({ dx, dy, score });
    }
  }
  candidates.sort((a, b) => a.score - b.score);
  let best = null,
    quality = -Infinity;
  for (const { dx, dy, score } of candidates.slice(0, 48)) {
    let robustness = 0;
    for (const delay of [-12, 0, 12]) {
      const time = (s.tick + delay) * dt;
      const [x, y] = place(s.level, s.checkpoint, time);
      const shifted = { ...s, tick: s.tick + delay, time, x, y };
      for (const [a, b] of [
        [0, 0],
        [4, 0],
        [-4, 0],
        [0, 4],
        [0, -4],
        [7, 7],
        [-7, 7],
        [7, -7],
        [-7, -7],
      ]) {
        const p = preview(shifted, dx + a, dy + b);
        if (p.index === next && p.mask === expected) robustness += a * b ? 1 : 4;
      }
    }
    const rank = robustness * 10 - score;
    if (rank > quality) {
      best = { tick: s.tick, dx, dy };
      quality = rank;
    }
  }
  assert(best, 'No safe shot for level ' + s.level.num + ' checkpoint ' + s.checkpoint);
  return best;
}

function checkShot(s, shot) {
  const label = 'level ' + s.level.num + ', tick ' + shot.tick;
  assert(s.tick <= shot.tick, label);
  while (s.tick < shot.tick) step(s);
  const checkpoint = s.checkpoint;
  assert.equal(s.mode, 'rest', label);
  const before = JSON.stringify(s);
  const p = preview(s, shot.dx, shot.dy);
  assert.equal(JSON.stringify(s), before, 'Aim guide mutated live state');
  assert.equal(p.index, checkpoint + 1, label);
  assert(launch(s, shot.dx, shot.dy), label);
  const events = [];
  while (s.mode === 'flight') {
    events.push(...step(s));
    assert(s.tick - shot.tick < 500, label);
  }
  assert.equal(s.tick, shot.tick + p.ticks, label);
  assert.equal(s.mask, p.mask, label);
  assert.deepEqual(p.points.at(-1), [s.x, s.y], label);
  assert.equal(events[0].type, 'jump', label);
  assert.equal(events.at(-1).type, p.type, label);
  return events;
}

function solve({ num, points }) {
  const s = create(num);
  const shots = [];
  for (let i = 0; i < points.length - 1; i++) {
    const ready = Math.ceil((s.tick + 120) / 4) * 4;
    while (s.tick < ready) step(s);
    const shot = findShot(s);
    shots.push(shot);
    checkShot(s, shot);
  }
  return { level: num, shots };
}

if (process.argv.includes('--write')) {
  const solutions = levels.map(solve);
  fs.writeFileSync(fixtures, '[\n' + solutions.map((x) => '  ' + JSON.stringify(x)).join(',\n') + '\n]\n');
}
const solutions = JSON.parse(fs.readFileSync(fixtures));
assert.equal(levels.length, 25);
assert.equal(solutions.length, 25);
let jumps = 0,
  flowers = 0;
for (const [i, { level, shots }] of solutions.entries()) {
  assert.equal(level, i + 1);
  const s = create(level);
  const log = shots.flatMap((shot) => checkShot(s, shot));
  assert.equal(s.mode, 'won');
  assert.equal(s.mask, 7, 'Missing blossom in level ' + level);
  assert.equal(s.misses, 0);
  assert.equal(log.filter((e) => e.type === 'win').length, 1);
  assert.equal(log.filter((e) => e.type === 'token').length, 3);
  if (s.level.portals.length)
    assert(
      log.some((e) => e.type === 'portal'),
      'Mirror bypass in ' + level,
    );
  if (s.level.gusts.length)
    assert(
      log.some((e) => e.type === 'wind'),
      'Wind bypass in ' + level,
    );
  jumps += shots.length;
  flowers += log.filter((e) => e.type === 'token').length;
}
console.log(
  'Verified ' +
    levels.length +
    ' wins, ' +
    jumps +
    ' successful launches, ' +
    flowers +
    ' blossoms, no misses.',
);
