import { withBrowser, logPage, offline, installClock } from './browser-kit.mjs';
import assert from 'node:assert/strict';

await withBrowser(async (b) => {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [],
    issues = [];
  logPage(p, errors);
  p.setDefaultTimeout(2700);
  await p.addInitScript(installClock);
  const ready = async () => {
    await p.waitForFunction(() => document.querySelector('[data-act=start]'), null, {
      polling: 20,
    });
    await p.evaluate(() => advance(0));
  };
  const press = (id) => p.evaluate((id) => action(id), id);
  const wait = (n) => p.evaluate((n) => advance(n), n);
  const jump = async () => {
    await press('hint');
    await press('hint');
    await wait(340);
  };
  const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('sakura-academy.v1')));
  const focus = () => p.evaluate(() => document.activeElement?.dataset?.act);
  await p.goto(offline);
  await ready();
  await p.keyboard.down('Enter');
  const opening = await p.locator('.dialogue p').textContent();
  await p.keyboard.down('Enter');
  await p.keyboard.up('Enter');
  if ((await p.locator('.dialogue p').textContent()) !== opening)
    issues.push('Held Enter skipped story');
  await press('skip');
  await press('overview');
  await press('pause');
  await press('resume');
  if ((await p.locator('[data-act=overview]').getAttribute('aria-label')) !== 'Follow Koma')
    issues.push('Incorrect overview label after pause');
  for (let i = 0; i < 3; i++) await jump();
  await press('next');
  await jump();
  const pending = (await state()).run;
  assert.equal(pending.num, 2);
  assert.equal(pending.checkpoint, 1);
  await p.keyboard.press('Escape');
  await press('levels');
  if ((await focus()) !== 'level-2')
    issues.push('Map focused ' + (await focus()) + ' instead of current level');
  await press('level-1');
  if ((await state()).run?.num !== 2) issues.push('Started replay overwrote unfinished run');
  for (let i = 0; i < 3; i++) await jump();
  if ((await state()).run?.num !== 2) issues.push('Finished replay lost current checkpoint');
  await p.reload();
  await ready();
  await press('start');
  if ((await state()).run?.checkpoint !== 1)
    issues.push('Continue after replay resumed wrong checkpoint');
  console.log('Navigation checks', issues);
  assert.deepEqual(issues, []);
  assert.deepEqual((await state()).run, pending);
  assert.deepEqual(errors, []);
  await p.close();
}, process.argv[2] || 'chromium');
