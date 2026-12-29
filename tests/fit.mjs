// Reflow real screens at the Playables example ratios, critical breakpoints,
// small embeds, phone safe areas, desktop, split screen and tablet sizes.
import { withBrowser, installClock, logPage, offline } from './browser-kit.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const browser = process.argv[2] || 'chromium';
const matrix = [
  [360, 1280],
  [360, 840],
  [360, 640],
  [768, 1024],
  [540, 540],
  [1024, 768],
  [640, 360],
  [840, 360],
  [1280, 360],
  [240, 320],
  [240, 426],
  [250, 890],
  [256, 144],
  [280, 653],
  [320, 180],
  [320, 240],
  [320, 320],
  [320, 480],
  [320, 481],
  [320, 568],
  [340, 481],
  [350, 340],
  [360, 320],
  [360, 480],
  [360, 500],
  [360, 720],
  [375, 667],
  [390, 844],
  [393, 852],
  [412, 915],
  [414, 896],
  [426, 240],
  [440, 441],
  [441, 442],
  [450, 320],
  [480, 270],
  [480, 320],
  [480, 480],
  [481, 320],
  [481, 481],
  [482, 481],
  [500, 375],
  [510, 320],
  [530, 500],
  [540, 360],
  [550, 375],
  [560, 320],
  [568, 320],
  [600, 800],
  [600, 600],
  [667, 375],
  [720, 405],
  [740, 360],
  [768, 540],
  [800, 600],
  [812, 375],
  [844, 390],
  [896, 414],
  [915, 412],
  [932, 430],
  [1024, 900],
  [1024, 1024],
  [1080, 1920],
  [1152, 864],
  [1280, 720],
  [1366, 768],
  [1440, 900],
  [1728, 1280],
  [1920, 1080],
  [2560, 1440],
  [3440, 1440],
  [3840, 2160],
  [390, 844, 47, 0, 34, 0],
  [844, 390, 0, 47, 21, 47],
  [932, 430, 0, 59, 21, 59],
  [667, 375, 0, 35, 21, 0],
  [320, 568, 24, 0, 20, 0],
  [360, 640, 36, 0, 24, 0],
  [568, 320, 0, 29, 18, 29],
  [375, 812, 44, 0, 34, 0],
  [720, 320, 0, 52, 24, 52],
];
if (process.argv.includes('--sweep')) {
  const cases = [];

  for (const w of [
    240, 270, 300, 320, 329, 345, 359, 370, 389, 410, 441, 460, 479, 480, 481, 500, 520, 540, 560,
    561, 580, 610, 620, 621, 640, 660, 720, 830, 900, 1080, 1300, 1700,
  ]) {
    for (const h of [
      180, 255, 282, 360, 375, 479, 480, 481, 520, 521, 529, 530, 531, 550, 580, 640, 720, 850,
      1050, 1200,
    ]) {
      if (w / h >= 0.24 && w / h <= 4.2) cases.push([w, h]);
    }
  }
  for (const w of [280, 320, 359, 360, 390, 460, 480, 540, 560, 568, 580, 660, 667, 720, 830, 900])
    for (let h of [320, 360, 412, 568, 640, 720, 800]) {
      if (w > h) cases.push([w, h, 0, 46, 24, 46]);
      else cases.push([w, h, 44, 0, 34, 0]);
    }

  const unique = new Map([...matrix, ...cases].map((v) => [v.join(','), v]));
  matrix.splice(0, matrix.length, ...unique.values());
}
const captures = new Set((process.env.CAPTURE || '').split(','));
await withBrowser(async (b) => {
  const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  const errors = [];
  logPage(p, errors);
  await p.addInitScript(installClock);
  await p.goto(offline);
  const ready = () =>
    p.waitForFunction(() => document.querySelector('[data-act=start]'), null, {
      polling: 25,
      timeout: 4000,
    });
  await ready();
  await p.evaluate(() => {
    sessionStorage.setItem('fresh', document.getElementById('screen').innerHTML);
    localStorage.setItem(
      'sakura-academy.v1',
      JSON.stringify({ v: 1, best: Array(24).fill(3), intro: true, clean: Array(24).fill(true) }),
    );
  });
  await p.reload();
  await ready();
  const screens = await p.evaluate(async () => {
    const app = document.getElementById('app'),
      root = document.getElementById('screen'),
      back = document.getElementById('backdrop');
    const snapshots = {};
    function capture(id, html = root.innerHTML) {
      snapshots[id] = {
        view: app.dataset.view,
        html,
        style: back.style.backgroundImage,
        scene: back.dataset.shot,
      };
    }
    advance(0);
    capture('new', sessionStorage.getItem('fresh'));
    capture('resume');
    action('help');
    capture('help');
    action('back');
    action('settings');
    capture('options');
    action('back');
    action('levels');
    capture('map');
    action('worldPrev');
    capture('previous');
    action('home');
    action('book');
    capture('book');
    for (let i = 0; i < 4; i++) action('bookPrev');
    action('read');
    action('advance');
    capture('story');
    action('skip');
    action('home');
    action('start');
    action('advance');
    capture('hud');
    action('pause');
    capture('paused');
    action('resume');
    for (let i = 0; i < 3; i++) {
      action('hint');
      if (i === 0) capture('hint');
      action('hint');
      advance(320);
    }
    capture('result');
    action('levels');
    action('home');
    capture('finish');
    action('start');
    action('skip');
    capture('ending');
    action('home');
    capture('again');
    window.show = (id) => {
      const x = snapshots[id];
      app.dataset.view = x.view;
      root.innerHTML = x.html;
      back.style.backgroundImage = x.style;
      back.dataset.shot = x.scene || '';
    };
    const stable = document.createElement('style');
    stable.textContent = '*{animation:none!important;transition:none!important}';
    document.head.append(stable);
    await document.fonts.ready;
    return Object.keys(snapshots);
  });
  const faults = [];
  for (const [width, height, t = 0, r = 0, bottom = 0, l = 0] of matrix) {
    await p.setViewportSize({ width, height });
    const id = width + 'x' + height + (t + r + bottom + l ? '-safe' : '');
    const bad = await p.evaluate(
      ({ screens, t, r, bottom, l }) => {
        const issues = [];
        for (const [k, v] of Object.entries({ top: t, right: r, bottom, left: l }))
          document.documentElement.style.setProperty('--safe-' + k, v + 'px');
        window.dispatchEvent(new Event('resize'));
        for (const scene of screens) {
          show(scene);
          const visible = (q) =>
            [...document.querySelectorAll(q)].filter(
              (el) => el.offsetWidth > 0 && el.offsetHeight > 0,
            );
          const add = (msg) => issues.push(scene + ' ' + msg);
          const name = (el) => el.dataset.act || el.id || el.classList[0] || el.localName;
          const panel = document.querySelector('.overlay');
          if (panel && panel.scrollWidth > panel.clientWidth + 1) add('horizontal scroll');
          const all = visible(
            'button,.stage,.counter,#tip,.heading,.dialogue p,h1,.flight-route,.book-page strong,.speaker',
          );
          for (let i = 0; i < all.length; i++) {
            const e = all[i],
              a = e.getBoundingClientRect(),
              n = name(e);
            if (a.left < l - 1 || a.right > innerWidth - r + 1) add('x ' + n);
            if (!panel && (a.top < t - 1 || a.bottom > innerHeight - bottom + 1)) add('y ' + n);
            if (e.matches('button,.counter,#tip,.stage') && e.scrollWidth > e.clientWidth + 2)
              add('clip ' + n);
            if (e.matches('button') && !e.disabled && !panel) {
              const hit = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2);
              if (!e.contains(hit)) add('blocked ' + n);
            }
            for (let j = 0; j < i; j++) {
              const f = all[j],
                d = f.getBoundingClientRect();
              if (
                Math.min(a.right, d.right) - Math.max(a.left, d.left) > 2 &&
                Math.min(a.bottom, d.bottom) - Math.max(a.top, d.top) > 2
              )
                add('overlap ' + name(f) + '/' + n);
            }
          }
          if (panel)
            for (const e of visible('button:not(:disabled)')) {
              e.scrollIntoView({ block: 'center' });
              const a = e.getBoundingClientRect();
              if (
                !e.contains(document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2))
              )
                add('unreachable ' + name(e));
            }
        }
        return issues;
      },
      { screens, t, r, bottom, l },
    );
    if (bad.length) faults.push({ id, bad });
    if (captures.has(id))
      for (let scene of (process.env.SCENES || 'again,map,story,hint,paused').split(',')) {
        await p.evaluate((scene) => show(scene), scene);
        await p.waitForTimeout(70);
        await p.screenshot({ path: '.work/' + scene + '-' + id + '.jpg', quality: 83 });
      }
  }
  fs.writeFileSync('.work/fit-' + browser + '.json', JSON.stringify(faults, null, 2));
  console.log(
    browser,
    matrix.length,
    'sizes x',
    screens.length,
    'screens.',
    faults.length,
    'sizes with issues',
    errors.length,
    'errors',
  );
  console.log(faults.slice(0, 2));
  assert.deepEqual(errors, []);
  assert.equal(faults.length, 0);
}, browser);
