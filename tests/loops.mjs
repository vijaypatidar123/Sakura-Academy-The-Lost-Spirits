// Replay an entire campaign repeatedly on the same save using public inputs.
// A controlled frame clock accelerates the animations without changing physics.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { withBrowser, offline, logPage, installClock } from './browser-kit.mjs';
const solutions = JSON.parse(fs.readFileSync('tests/solutions.json', 'utf8'));
const kind = process.argv[2] || 'chromium';
const viewports = [
  [390, 844],
  [844, 390],
  [320, 568],
  [568, 320],
  [1024, 768],
  [320, 320],
  [1280, 720],
];
await withBrowser(async (b) => {
  const p = await b.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } });
  const errors = [];
  logPage(p, errors);
  p.setDefaultTimeout(3000);
  await p.addInitScript(installClock);
  const cdp = kind === 'chromium' ? await p.context().newCDPSession(p) : null;
  const button = (id) => p.evaluate((id) => action(id), id);
  const advance = (ticks) => p.evaluate((ticks) => advance(ticks), ticks);
  const save = () => p.evaluate(() => JSON.parse(localStorage.getItem('sakura-academy.v1')));
  const view = () => p.evaluate(() => document.getElementById('app').dataset.view);
  const start = async () => {
    await p.waitForFunction(() => document.querySelector('[data-act=start]'), null, {
      polling: 25,
    });
    await advance(0);
    await button('start');
  };
  const story = () =>
    p.evaluate(() => {
      for (let n = 0; n < 12 && document.querySelector('[data-act=advance]'); n++)
        action('advance');
    });
  const rotate = (i) => {
    const [width, height] = viewports[i % viewports.length];
    return p.setViewportSize({ width, height });
  };
  const drag = async (dx, dy, touch) => {
    const { width: w, height: h } = p.viewportSize();
    const f = Math.max(68, Math.min(200, w * 0.31, h * 0.34)) / 170;
    const x = w * 0.55,
      y = h * 0.41;
    if (touch && cdp) {
      const event = (type, x, y) =>
        cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y, id: 1 }] : [] });
      await event('touchStart', x, y);
      await event('touchMove', x + dx * f, y + dy * f);
      await event('touchEnd');
    } else {
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(x + dx * f, y + dy * f);
      await p.mouse.up();
    }
  };
  const expectRun = async (level, checkpoint) => {
    const snap = await save();
    assert.deepEqual(
      [snap.run?.num, snap.run?.checkpoint],
      [level, checkpoint],
      'Unexpected saved position after level ' + level + ' step ' + checkpoint,
    );
    assert.equal(await p.locator('#route').getAttribute('data-point'), String(checkpoint));
  };
  await p.goto(offline);
  for (let pass = 0; pass < 3; pass++) {
    let launches = 0,
      misses = 0,
      reloads = 0;
    await start();
    for (const { level, shots } of solutions) {
      await rotate(level + pass);
      await story();
      assert.equal(await view(), 'game');
      await expectRun(level, 0);
      let prev = 0;
      if (pass === 2) {
        await drag(0, 85, false);
        await advance(320);
        await expectRun(level, 0);
        assert.equal((await save()).run.misses, 1);
        misses++;
      }
      for (const [index, { tick, dx, dy }] of shots.entries()) {
        if (pass === 0) {
          await advance(tick - prev);
          prev = tick;
          await drag(dx, dy, true);
        } else {
          // Hold a hint before releasing so moving targets have time to change.
          await advance((level * 37 + index * 59 + pass * 11) % 137);
          await button('hint');
          await advance((level * 91 + index * 53 + pass * 17) % 210);
          await button('hint');
        }
        launches++;
        if (!index && level % 3 === 0) {
          await advance(12);
          await button('pause');
          await advance(400);
          assert.equal(await view(), 'pause');
          await rotate(level + pass + 1);
          await button('resume');
          prev += 12;
        }
        if (index + 1 < shots.length) {
          const wait = pass === 0 ? shots[index + 1].tick - prev - 5 : 220;
          await advance(wait);
          prev += wait;
          await expectRun(level, index + 1);
          if (index === 0 && pass === 1 && level % 5 === 0) {
            await p.reload();
            await start();
            await expectRun(level, index + 1);
            reloads++;
          }
        } else {
          await advance(350);
          const snapshot = await save();
          assert.equal(await view(), 'result', 'No result at ' + level);
          assert.equal(snapshot.best[level - 1], 3, 'Best score changed at ' + level);
          assert.equal(snapshot.clean[level - 1], true);
          assert.equal(snapshot.run, null);
          await button('next');
        }
      }
    }
    await story();
    assert.equal(await view(), 'ending');
    const result = await save();
    assert(result.ending);
    assert.equal(
      result.best.reduce((s, n) => s + n, 0),
      75,
    );
    await button('book');
    assert.equal(await p.locator('.medals .awarded').count(), 3);
    for (let i = 4; i >= 0; i--) {
      assert.equal(await p.locator('ol li strong').count(), 5);
      await button('read');
      await story();
      assert.equal(await view(), 'book');
      if (i) await button('bookPrev');
    }
    await button('home');
    assert.match(await p.locator('[data-act=start]').innerText(), /Play again/);
    assert.deepEqual(errors, []);
    console.log({
      kind,
      pass: pass + 1,
      levels: 25,
      launches,
      misses,
      reloads,
      errors: errors.length,
    });
  }
  // A held hint used to miss the second blossom as the landing moved.
  await button('levels');
  await button('level-25');
  await rotate(6);
  await advance(120);
  await drag(-72, 120, false);
  await advance(172);
  await expectRun(25, 1);
  await button('hint');
  await advance(72);
  await button('hint');
  await advance(220);
  await expectRun(25, 2);
  assert.equal((await save()).run.mask, 3, 'Held hint lost the second blossom');
  assert.deepEqual(errors, []);
  console.log('Held hint collected the second blossom on the moving platform.');
  await p.close();
}, kind);
