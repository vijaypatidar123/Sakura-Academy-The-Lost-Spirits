import { withBrowser, logPage, offline, installClock } from './browser-kit.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const solutions = JSON.parse(fs.readFileSync('tests/solutions.json', 'utf8'));
const qa = fs.mkdtempSync(path.resolve('.work/host-'));
execFileSync('unzip', ['-q', 'release/Sakura-Academy-Playables.zip', '-d', qa]);
const csp =
  "default-src 'none'; script-src 'report-sample' 'self' 'unsafe-eval' 'unsafe-inline' blob: https://www.youtube.com/game_api/v0 https://www.youtube.com/game_api/v0/ https://www.youtube.com/game_api/v1 https://www.youtube.com/game_api/v1/; object-src 'none'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' blob: data:; media-src 'self' blob:; font-src 'self' data: https://fonts.googleapis.com https://fonts.gstatic.com; connect-src 'self' blob: data:; sandbox allow-pointer-lock allow-same-origin allow-scripts; base-uri 'self'; manifest-src 'self'; worker-src 'self' blob:";
const sdk = `
const records={order:[],saves:[],scores:[],warnings:0,errors:0};
window.records=records;
window.ytgame={
 game:{firstFrameReady(){records.order.push('start')},
   gameReady(){records.order.push('ready')},
   async loadData(){records.order.push('load');return ''},
   async saveData(j){records.saves.push(JSON.parse(j))}},
 system:{onAudioEnabledChange:f=>records.sound=f,isAudioEnabled:()=>true,
  onPause:f=>records.pause=f,onResume:f=>records.resume=f},
 engagement:{sendScore:async({value})=>{records.scores.push(value)}},
 health:{logError:()=>records.errors++,logWarning:()=>records.warnings++}
};`;
// Use a virtual time source for reproducible release timing. All game input is
// sent as ordinary pointer events, with no game state, physics or saves injected.
async function fullRun(b) {
  const p = await b.newPage({ viewport: { width: 900, height: 550 } });
  const inspector = b.browserType().name() === 'chromium' ? await p.context().newCDPSession(p) : null;
  const heapSamples = [];
  const sampleHeap = async () => {
    if (inspector) heapSamples.push((await inspector.send('Runtime.getHeapUsage')).usedSize);
  };
  const errors = [],
    denied = [];
  logPage(p, errors);
  p.setDefaultTimeout(3000);
  const origin = 'https://playable.test/';
  await p.route('**/*', (route) => {
    const u = route.request().url();
    if (u === 'https://www.youtube.com/game_api/v1')
      return route.fulfill({ contentType: 'text/javascript', body: sdk });
    if (u.startsWith(origin) && fs.existsSync(path.join(qa, u.slice(origin.length))))
      return route.fulfill({
        path: path.join(qa, u.slice(origin.length)),
        headers: { 'Content-Security-Policy': csp },
      });
    denied.push(u);
    return route.abort();
  });
  await p.addInitScript(() => {
    const NativeContext = window.AudioContext;
    window.AudioContext = class extends NativeContext {
      constructor() {
        super();
        window.audioMonitor = this;
      }
    };
  });
  await p.addInitScript(installClock);
  await p.goto(origin + 'index.html');
  await p.waitForFunction(() => window.records?.order.includes('ready'), null, { polling: 25 });
  assert.deepEqual(await p.evaluate(() => records.order), ['start', 'load', 'ready']);
  await p.evaluate(() => {
    advance(0);
    action('start');
  });
  const advance = (n) => p.evaluate((n) => window.advance(n), n);
  const aim = async (dx, dy) => {
    const factor = 187 / 170;
    await p.mouse.move(455, 233);
    await p.mouse.down();
    await p.mouse.move(455 + dx * factor, 233 + dy * factor);
    await advance(0);
  };
  let shots = 0;
  for (let { level, shots: route } of solutions) {
    await p.evaluate(() => {
      while (document.querySelector('[data-act=advance]')) action('advance');
    });
    assert.equal(await p.locator('.stage b').textContent(), String(level).padStart(2, '0'));
    if (level === 1) {
      // This second jump used to reach the gate without the middle lantern.
      await aim(-75, 144);
      await p.mouse.up();
      await advance(200);
      assert.equal(await p.evaluate(() => records.saves.at(-1).run.checkpoint), 1);
      await aim(-120, 120);
      assert.match(await p.locator('#tip').textContent(), /Too far/);
      await p.screenshot({ path: '.work/overshoot.jpg' });
      await p.mouse.up();
      await advance(200);
      const saved = await p.evaluate(() => records.saves.at(-1));
      assert.equal(saved.best[0], -1);
      assert.equal(saved.run.checkpoint, 1);
      assert.equal(saved.run.misses, 1);
      assert.equal(saved.run.mask, 1);
      assert.equal(await p.evaluate(() => records.scores.length), 0);
      assert.equal(await p.locator('[data-act=hint]').isEnabled(), true);
      await aim(-72, 87);
      assert.doesNotMatch(await p.locator('#tip').textContent(), /Too far/);
      await p.mouse.up();
      await advance(200);
      assert.equal(await p.evaluate(() => records.saves.at(-1).run.checkpoint), 2);
      await p.evaluate(() => action('restart'));
      console.log('Premature gate jump blocked, checkpoint preserved and retry succeeded.');
    }
    let prev = 0;
    for (let { tick, dx, dy } of route) {
      await advance(tick - prev);
      prev = tick;
      await aim(dx, dy);
      if (shots === 0 || ([6, 13, 18, 25].includes(level) && tick === 120))
        await p.screenshot({ path: '.work/level' + level + '.jpg' });
      await p.mouse.up();
      shots++;
      await sampleHeap();
      if (shots === 1) {
        await p.waitForFunction(() => window.audioMonitor?.state === 'running', null, {
          polling: 25,
        });
        await advance(20);
        prev += 20;
        const before = await p.evaluate(() => {
          records.sound(false);
          records.pause();
          advance(250);
          return [
            KomaPlatform.paused,
            KomaPlatform.audioEnabled,
            document.getElementById('field').toDataURL().slice(-1000),
          ];
        });
        assert.deepEqual(before.slice(0, 2), [true, false]);
        await p.waitForFunction(() => window.audioMonitor.state === 'suspended', null, {
          polling: 25,
        });
        await advance(500);
        const after = await p.evaluate(() => {
          const tail = document.getElementById('field').toDataURL().slice(-1000);
          records.resume();
          records.sound(true);
          advance(0);
          return [KomaPlatform.paused, KomaPlatform.audioEnabled, tail];
        });
        assert.deepEqual(after, [false, true, before[2]]);
        await p.waitForFunction(() => window.audioMonitor.state === 'running', null, {
          polling: 25,
        });
      }
    }
    await advance(350);
    const info = await p.evaluate(() => [
      document.getElementById('app').dataset.view,
      records.saves.at(-1),
      document.querySelectorAll('.earned .lit').length,
    ]);
    assert.equal(
      info[0],
      'result',
      'Level ' + level + ' ' + JSON.stringify(info[1]?.run) + ' ' + errors[0],
    );
    assert.equal(info[1].best[level - 1], 3);
    assert.equal(info[1].clean[level - 1], true);
    assert.equal(info[2], 3);
    await sampleHeap();
    if (level === 25) {
      await p.waitForTimeout(300);
      await p.screenshot({ path: '.work/win.jpg' });
    }
    await p.evaluate(() => action('next'));
  }
  await p.evaluate(() => {
    while (document.querySelector('[data-act=advance]')) action('advance');
    advance(2);
  });
  assert.equal(await p.locator('#app').getAttribute('data-view'), 'ending');
  const out = await p.evaluate(() => ({
    wins: records.saves.at(-1).best.filter((n) => n >= 0).length,
    complete: records.saves.at(-1).ending,
    score: records.scores.at(-1),
    maxSave: Math.max(...records.saves.map((s) => JSON.stringify(s).length)),
    errors: records.errors + records.warnings,
  }));
  console.log(
    'Uploaded-format ZIP under published CSP with simulated SDK:',
    out,
    'pointer launches:',
    shots,
  );
  assert.ok(out.complete && out.wins === 25 && out.score === 75 && out.errors === 0);
  assert.deepEqual(denied, []);
  if (inspector) {
    const high = Math.max(...heapSamples);
    console.log('Largest sampled JS heap', high, 'bytes in', heapSamples.length, 'samples.');
    assert(high < 512000000);
    await inspector.detach();
  }
  assert.deepEqual(errors, []);
  await p.close();
}
async function local(b) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  p.setDefaultTimeout(2500);
  const errors = [];
  logPage(p, errors);
  const tap = (id) => p.locator('[data-act="' + id + '"]').tap();
  await p.goto(offline);
  await tap('settings');
  await tap('toggle-reduced');
  await tap('back');
  await tap('levels');
  assert.ok(await p.locator('[data-act=level-2]').isDisabled());
  await tap('level-1');
  await tap('skip');
  await tap('overview');
  await tap('overview');
  const cdp = await p.context().newCDPSession(p);
  const touch = (type, x, y) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y, id: 1 }] : [] });
  await touch('touchStart', 210, 385);
  await touch('touchMove', 156.66, 487.4);
  await touch('touchEnd');
  await p.waitForTimeout(220);
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForFunction(
    () => JSON.parse(localStorage.getItem('sakura-academy.v1')).run.checkpoint === 1,
  );
  await touch('touchStart', 455, 140);
  await touch('touchMove', 361.4, 233.6);
  await p.waitForFunction(() => document.querySelector('#tip').textContent.includes('Too far'));
  await touch('touchEnd');
  await p.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem('sakura-academy.v1')).run?.misses === 1 &&
      !document.querySelector('[data-act=hint]').disabled,
  );
  assert.equal(await p.locator('#route').getAttribute('data-point'), '1');
  await tap('pause');
  await tap('resume');
  await p.reload();
  await tap('start');
  assert.equal(await p.locator('#flowers .lit').count(), 1);
  await p.keyboard.press('ArrowUp');
  await p.keyboard.press('Space');
  await p.waitForFunction(
    () => JSON.parse(localStorage.getItem('sakura-academy.v1')).run.attempts >= 3,
  );
  await p.keyboard.press('Escape');
  await tap('restart');
  await tap('hint');
  await tap('hint');
  await p.waitForFunction(
    () => JSON.parse(localStorage.getItem('sakura-academy.v1')).run.checkpoint === 1,
  );
  await p.keyboard.press('Escape');
  await tap('home');
  await tap('book');
  await tap('bookNext');
  assert.ok(await p.locator('[data-act=read]').isDisabled());
  assert.deepEqual(errors, []);
  console.log(
    'Offline launch, settings, touch, mid-flight rotation, checkpoint reload, keyboard, restart, hint and chapter locks passed.',
  );
  await p.close();
}
const browser = process.argv[2] || 'chromium';
try {
  await withBrowser(async (b) => {
    await fullRun(b);
    if (browser === 'chromium') await local(b);
  }, browser);
} finally {
  fs.rmSync(qa, { recursive: true });
}
