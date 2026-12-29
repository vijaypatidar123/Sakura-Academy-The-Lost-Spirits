import { withBrowser, logPage, offline } from './browser-kit.mjs';
import assert from 'node:assert/strict';
async function check(browser) {
  const p = await browser.newPage({ viewport: { width: 820, height: 620 } });
  const errors = [];
  logPage(p, errors);
  p.setDefaultTimeout(3200);
  const click = (id) => p.locator('[data-act="' + id + '"]').click();
  try {
    await p.goto(offline);
    await click('start');
    await click('skip');
    await p.mouse.move(400, 300);
    await p.mouse.down();
    await p.mouse.move(312, 469);
    await p.mouse.up();
    await p.waitForFunction(
      () => document.querySelector('#tip')?.textContent === 'Jump to the next lantern.',
    );
    await click('pause');
    await click('resume');
    for (let i = 2; i <= 3; i++) {
      await click('hint');
      await click('hint');
      if (i === 2)
        await p.waitForFunction(() => document.querySelector('#tip')?.textContent?.includes('Reach'));
    }
    await p.locator('[data-act=next]').waitFor();
    await click('next');
    await p.reload();
    await p.locator('[data-act=start]').waitFor();
    console.log(
      'After reload:',
      await p.locator('[data-act=start]').innerText(),
      await p.locator('#notice').textContent(),
    );
    await click('start');
    assert.equal(await p.locator('.stage b').textContent(), '02');
    await p.setViewportSize({ width: 320, height: 568 });
    await click('pause');
    await click('settings');
    await click('toggle-music');
    await click('back');
    assert.deepEqual(errors, []);
    console.log(
      'Offline mouse, hints, pause, level completion, resize, settings and save restoration passed.',
    );
  } finally {
    if (errors.length) console.log(errors.slice(0, 3));
    await p.close();
  }
}
await withBrowser(check, process.argv[2] || 'chromium');
