// Exercise live play after a collapsed embed, repeated turns, and high DPI.
import { withBrowser, offline, installClock, logPage } from './browser-kit.mjs';
import assert from 'node:assert/strict';
const browser = process.argv[2] || 'chromium';
const cases = [
  [320, 180],
  [360, 1280],
  [1280, 360],
  [390, 844, 47, 0, 34, 0],
  [844, 390, 0, 47, 21, 47],
  [320, 320],
  [768, 1024],
  [1024, 768],
  [1280, 720],
];
await withBrowser(async (b) => {
  for (const density of [1, 2, 3]) {
    const p = await b.newPage({
      viewport: { width: 360, height: 1 },
      deviceScaleFactor: density,
      hasTouch: true,
    });
    const errors = [];
    logPage(p, errors);
    p.setDefaultTimeout(4000);
    await p.addInitScript(installClock);
    await p.goto(offline);
    await p.waitForFunction(() => document.querySelector('[data-act=start]'), null, {
      polling: 25,
    });
    const size = async ([width, height, t = 0, r = 0, b = 0, l = 0]) => {
      await p.setViewportSize({ width, height });
      const dims = await p.evaluate(
        ({ t, r, b, l }) => {
          for (const [side, value] of Object.entries({ top: t, right: r, bottom: b, left: l }))
            document.documentElement.style.setProperty('--safe-' + side, value + 'px');
          dispatchEvent(new Event('resize'));
          advance(1);
          const canvas = document.querySelector('#field');
          return [canvas.width, canvas.height];
        },
        { t, r, b, l },
      );
      assert.ok(dims[0] >= width && dims[1] >= height);
      assert.ok(Math.abs(dims[0] / width - dims[1] / height) < 0.01);
    };
    await size(cases[3]);
    await p.evaluate(() => {
      action('start');
      action('skip');
      action('hint');
      advance(1);
    });
    for (const variant of cases) {
      await size(variant);
      const [width, height] = variant;
      if (browser === 'chromium' && density === 2) {
        await p.waitForTimeout(50);
        await p.evaluate(() => advance(1));
        await p.screenshot({
          path: '.work/play-' + width + 'x' + height + '.jpg',
          quality: 89,
          scale: 'css',
        });
      }
      assert.equal(await p.locator('[data-act=hint]').textContent(), 'Launch');
    }
    for (let jump = 0; jump < 3; jump++) {
      if (jump) await p.evaluate(() => action('hint'));
      await p.evaluate(() => {
        action('hint');
        advance(20);
      });
      await size(cases[jump]);
      await p.evaluate(() => advance(14));
      await size(cases[jump + 4]);
      await p.evaluate(() => advance(280));
      if (jump < 2)
        assert.equal(await p.locator('#route').getAttribute('data-point'), String(jump + 1));
    }
    assert.equal(await p.locator('.earned .lit').count(), 3);
    await p.evaluate(() => action('next'));
    assert.equal(await p.locator('.stage b').textContent(), '02');
    assert.deepEqual(errors, []);
    console.log(
      browser,
      'DPR',
      density,
      'launch after 1px height, live resize, rotation mid-jump, continued with 3 blossoms.',
    );
    await p.close();
  }
}, browser);
