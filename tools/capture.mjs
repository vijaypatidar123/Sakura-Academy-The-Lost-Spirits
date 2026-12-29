// Capture selected moments using normal mouse input and a controlled video clock.
import fs from 'node:fs';
import { withBrowser, offline, logPage } from '../tests/browser-kit.mjs';
const solutions = JSON.parse(fs.readFileSync('tests/solutions.json', 'utf8'));
const entries = process.argv.slice(2).map(Number);
fs.mkdirSync('.work/shots', { recursive: true });
await withBrowser(async (b) => {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }),
    errors = [];
  logPage(p, errors);
  await p.addInitScript(() => {
    let time = 100,
      frame;
    window.requestAnimationFrame = (fn) => {
      frame = fn;
      return 1;
    };
    window.cancelAnimationFrame = () => {
      frame = null;
    };
    window.step = (ticks) => {
      do {
        let count = Math.min(ticks, 8);
        time += (1000 * count) / 120;
        ticks -= count;
        frame(time);
      } while (ticks > 0);
    };
  });
  const advance = (n) => p.evaluate((n) => step(n), n);
  await p.goto(offline);
  await p.waitForFunction(() => document.querySelector('[data-act=start]'), null, {
    polling: 50,
    timeout: 3000,
  });
  await advance(0);
  // Load a completed player profile so each scene is selectable from the map.
  await p.evaluate(() =>
    localStorage.setItem(
      'sakura-academy.v1',
      JSON.stringify({ v: 1, best: Array(25).fill(3), ending: true, intro: true }),
    ),
  );
  await p.reload();
  await p.waitForFunction(() => document.querySelector('[data-act=start]'), null, {
    polling: 50,
    timeout: 3000,
  });
  await advance(0);
  const click = (id) =>
    p.evaluate((id) => document.querySelector('[data-act="' + id + '"]').click(), id);
  for (const lvl of entries) {
    if (await p.locator('.hud').count()) await click('pause');
    await click('levels');
    while (!(await p.locator('[data-act=level-' + lvl + ']').count())) {
      let curr = await p.locator('.node').first().getAttribute('data-act');
      await click(Number(curr.slice(6)) < lvl ? 'worldNext' : 'worldPrev');
    }
    await click('level-' + lvl);
    await p.waitForTimeout(125);
    const start = lvl === 25 ? 300 : 0,
      goal = start + 480;
    const events = solutions[lvl - 1].shots;
    let prev = 0,
      dragging = false;
    async function reach(t) {
      for (const shot of events) {
        if (shot.tick <= prev || shot.tick > t) continue;
        await advance(shot.tick - prev);
        prev = shot.tick;
        if (!dragging) {
          await p.mouse.move(640, 330);
          await p.mouse.down();
        }
        await p.mouse.move(640 + (shot.dx * 200) / 170, 330 + (shot.dy * 200) / 170);
        await p.mouse.up();
        dragging = false;
      }
      await advance(t - prev);
      prev = t;
    }
    await reach(start);
    for (let i = 0; i < 96; i++) {
      const tick = start + 5 * i;
      for (const shot of events) {
        let dt = shot.tick - tick;
        if (dt <= 0 || dt > 75) continue;
        if (!dragging) {
          await p.mouse.move(640, 330);
          await p.mouse.down();
          dragging = true;
        }
        let k = Math.min(1, (75 - dt) / 54);
        k = k * k * (3 - 2 * k);
        await p.mouse.move(640 + ((shot.dx * 200) / 170) * k, 330 + ((shot.dy * 200) / 170) * k);
      }
      await reach(tick);
      const name =
        '.work/shots/' + String(lvl).padStart(2, '0') + '-' + String(i).padStart(3, '0') + '.jpg';
      await p.screenshot({ path: name, quality: 94 });
    }
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('sakura-academy.v1')).run);
    console.log(lvl, 'frames captured', saved);
    if (saved?.misses) throw Error('miss during recording');
  }
  if (errors.length) throw Error(errors[0]);
});
