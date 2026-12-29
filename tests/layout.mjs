import { withBrowser, logPage, offline } from './browser-kit.mjs';
let errors = [],
  faults = [];
await withBrowser(async (b) => {
  const p = await b.newPage();
  logPage(p, errors);
  p.setDefaultTimeout(1600);
  await p.goto(offline);
  const click = async (id) =>
    p.evaluate((k) => document.querySelector('[data-act="' + k + '"]').click(), id);
  const sizes = [
    [320, 568],
    [360, 1280],
    [560, 320],
    [320, 320],
    [1024, 900],
    [1024, 768],
    [768, 1024],
    [900, 360],
    [1280, 360],
    [390, 844],
    [1440, 900],
    [1728, 1280],
    [2560, 1440],
  ];
  const check = async (name, shots = []) => {
    for (let [w, h] of sizes) {
      await p.setViewportSize({ width: w, height: h });
      const result = await p.evaluate(() => {
        const bad = [];
        let buttons = Array.from(document.querySelectorAll('button')).filter(
          (b) => b.offsetWidth > 0 && b.offsetHeight > 0,
        );
        for (let b of buttons) {
          let r = b.getBoundingClientRect(),
            p = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          if (b.scrollWidth > b.clientWidth + 1) bad.push('clip ' + b.dataset.act);
          if ((!p || !b.contains(p)) && !b.closest('.overlay')) bad.push('hit ' + b.dataset.act);
          if (r.left < -1 || r.right > innerWidth + 1) bad.push('edge ' + b.dataset.act);
        }
        return bad;
      });
      if (result.length) faults.push([w, h, name, result]);
      if (shots.includes(w + 'x' + h)) {
        await p.waitForTimeout(100);
        await p.screenshot({ path: '.work/' + name + w + 'x' + h + '.jpg', quality: 81 });
      }
    }
  };
  await p.locator('[data-act=start]').waitFor();
  await check('title', ['1024x900', '320x320', '360x1280', '1280x360', '560x320']);
  await click('levels');
  await check('map', ['320x320', '360x1280']);
  await click('level-1');
  await check('intro', ['360x1280', '390x844']);
  await click('skip');
  await check('hud', ['320x320', '560x320']);
  await click('pause');
  await check('pause', ['560x320']);
  await click('help');
  await check('help');
  await click('back');
  await click('home');
  await click('book');
  await check('book');
  if (errors.length || faults.length) throw Error(JSON.stringify({ errors, faults }));
  console.log(
    'Menu, story, level map, HUD and modal controls checked at ' + sizes.length + ' viewport sizes.',
  );
});
