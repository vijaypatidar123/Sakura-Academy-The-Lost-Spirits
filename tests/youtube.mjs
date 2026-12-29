// Optional online development test. The public suite and YouTube SDK are live.
// The game URL resolves inside the isolated browser, without a server or upload.
import { withBrowser } from './browser-kit.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
const zip = 'release/Sakura-Academy-Playables.zip';
const origin = 'https://localhost:8000/';
const files = execFileSync('unzip', ['-Z1', zip], { encoding: 'utf8' }).trim().split('\n');
const csp = fs.readFileSync('tests/browser.mjs', 'utf8').match(/const csp =\s*"([^"]+)"/)[1];
const campaign = JSON.parse(fs.readFileSync('tests/solutions.json', 'utf8'));
await withBrowser(async (b) => {
  const p = await b.newPage({ viewport: { width: 1600, height: 1070 } });
  p.setDefaultTimeout(7500);
  const errors = [];
  await p.route(origin + '**', (route) => {
    const file = new URL(route.request().url()).pathname.slice(1) || 'index.html';
    if (!files.includes(file)) return route.abort();
    const contentType = {
      html: 'text/html',
      css: 'text/css',
      js: 'application/javascript',
      webp: 'image/webp',
      mp3: 'audio/mpeg',
      woff2: 'font/woff2',
    }[file.split('.').at(-1)];
    return route.fulfill({
      body: execFileSync('unzip', ['-p', zip, file], { maxBuffer: 2000000 }),
      contentType,
      headers: { 'Content-Security-Policy': csp },
    });
  });
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
  await p.goto('https://developers.google.com/youtube/gaming/playables/test_suite', {
    waitUntil: 'domcontentloaded',
    timeout: 18000,
  });
  const suite = p.locator('devsite-youtube-playables-test-suite');
  const url = suite.locator('input[type=url]');
  const logs = () =>
    suite.locator('*').evaluateAll((nodes) =>
      nodes
        .filter((n) => n.children.length === 0 && n.innerText)
        .map((n) => n.innerText.trim())
        .join(' '),
    );
  await url.fill(origin + 'index.html');
  const [game] = await Promise.all([
    p.waitForEvent('framenavigated', { predicate: (f) => f.url().startsWith(origin) }),
    url.press('Enter'),
  ]);
  assert(game, 'Game frame unavailable');
  const click = (act) => game.locator('[data-act="' + act + '"]').click();
  const control = async (text) => {
    const buttons = suite.locator('button');
    const labels = await buttons.allInnerTexts();
    const match = labels.findIndex((x) => x.trim() === text);
    assert(match >= 0, 'No control ' + text);
    await buttons.nth(match).click();
  };
  await click('start');
  await click('skip');
  await control('screen_rotation');
  await game.waitForFunction(() => innerWidth > innerHeight);
  await control('volume_up');
  await game.waitForFunction(() => !KomaPlatform.audioEnabled);
  await control('pause');
  await game.waitForFunction(() => KomaPlatform.paused);
  await control('play_arrow');
  await game.waitForFunction(() => !KomaPlatform.paused);
  if (!(await game.evaluate(() => KomaPlatform.audioEnabled))) await control('volume_off');
  await game.waitForFunction(() => KomaPlatform.audioEnabled);
  console.log('Verified live host rotation, mute, pause, resume and unmute.');
  const snap = async (name) => {
    await url.scrollIntoViewIfNeeded();
    await p.waitForTimeout(450);
    await p.screenshot({ path: '.work/' + name + '.png' });
  };
  let jumps = 0;
  for (const { level, shots } of campaign) {
    if (await game.locator('[data-act=skip]').count()) await click('skip');
    assert.equal(Number(await game.locator('.stage b').textContent()), level);
    if (level === 6 || level === 11 || level === 16 || level === 21)
      await control('screen_rotation');
    for (const _ of shots) {
      await game.waitForFunction(() => document.querySelector('[data-act=hint]:enabled'));
      await click('hint');
      await click('hint');
      jumps++;
    }
    await game.locator('[data-act=next]').waitFor();
    console.log('Level', level, await game.locator('.performance').innerText());
    if (level === 1) {
      await snap('sdk-1');
      console.log('Suite startup', (await logs()).slice(0, 1100));
    }
    if (level === 25) await snap('sdk-25');
    await click('next');
  }
  await click('skip');
  assert.match(await game.locator('body').innerText(), /All 25 levels complete/);
  await snap('sdk-ending');
  console.log('Ending', await game.locator('body').innerText());
  const report = await logs();
  console.log('Suite', report.slice(0, 440), report.match(/Score sent was valid: \d+/g)?.at(-1));
  // The suite adds the heap check after observing the game for a while.
  const totals = report.match(/MUST\s+(\d+)\s*\/\s*(\d+)\s+passed/);
  assert(totals && Number(totals[2]) >= 5, 'Required SDK check count missing');
  assert.equal(Number(totals[1]), Number(totals[2]), 'Required SDK checks failed');
  assert.match(report, /SHOULD\s+check_circle\s+gameReady.*?check_circle\s+sendScore/);
  assert.match(report, /Score sent was valid:/);
  assert.deepEqual(errors, []);
  console.log('Campaign completed', jumps, 'launches.');
  await p.close();
}, 'chromium');
