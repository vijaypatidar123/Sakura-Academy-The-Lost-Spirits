'use strict';
(() => {
  const E = KomaEngine,
    P = KomaPlatform,
    A = KomaAudio,
    R = KomaPaint;
  const { icon, button: btn, circle, pad, flowers, worlds, worldArt, wishing, stories } = KomaUI;
  const $ = (id) => document.getElementById(id);
  const app = $('app'),
    screen = $('screen'),
    field = $('field'),
    back = $('backdrop');
  let profile,
    s,
    view = 'loading',
    mapPage = 0,
    bookPage = 0,
    returnTo = 'home',
    storyKey,
    storyPage,
    revisit = false;
  let boardClock = 0,
    raf = 0,
    last = 0,
    seconds = 0,
    acc = 0,
    finishedAt = null,
    toastUntil = 0;
  let pull = null,
    pointer = null,
    assisting = false,
    overview = false,
    tip = '',
    tipUntil = 0,
    keyboard = false,
    booted = false;
  const count = () => profile.best.filter((n) => n >= 0).length;
  const score = () => profile.best.reduce((n, b) => n + Math.max(0, b), 0);
  const next = () => {
    let i = profile.best.indexOf(-1);
    return i < 0 ? 26 : i + 1;
  };
  const current = () => profile.run?.num || Math.min(25, next());
  const blossoms = (n) => (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1);
  const source = (name) => window.BundledArt?.[name] || 'assets/' + name + '.webp';
  const backdrop = (name) => {
    back.style.backgroundImage = 'url("' + source(name) + '")';
  };
  const save = () => P.save(profile);
  function notice(str, duration = 4) {
    $('notice').textContent = str;
    toastUntil = seconds + duration;
  }
  function cancel() {
    pointer = null;
    pull = null;
    assisting = false;
  }
  function render(id, html, focus) {
    cancel();
    frame.redraw = true;
    view = id;
    app.dataset.view = id;
    screen.innerHTML = html;
    if (id !== 'game') {
      if (document.activeElement === field) field.blur();
      field.tabIndex = -1;
      field.setAttribute('aria-hidden', 'true');
    }
    const target =
      screen.querySelector(focus || 'button:not(:disabled)') ||
      screen.querySelector('button:not(:disabled)');
    if (target && keyboard) target.focus({ preventScroll: !target.closest('.overlay') });
    if (profile) app.classList.toggle('reduce', profile.reduced);
  }
  const sumBar = () =>
    '<div class="counter">' +
    icon('letter') +
    count() +
    ' / 25 <b></b>' +
    icon('flower') +
    score() +
    ' / 75</div>';
  function home() {
    s = null;
    A.track('spring');
    back.style.backgroundImage = '';
    const fresh = !profile.run && !count();
    const label = fresh
      ? 'Play'
      : profile.run || next() <= 25
        ? 'Continue'
        : !profile.ending
          ? 'Finish story'
          : 'Play again';
    render(
      'home',
      `
  <div class="corners">${circle('help', 'How to play', 'help')}${circle('settings', 'Settings', 'gear')}</div>
  <div class="title-block">
    <h1><span class="sakura">Sakura${icon('star')}${icon('star')}</span>
    <span class="academy"><i>${icon('flower')}</i>Academy<i>${icon('flower')}</i></span>
    <span class="lost">The Lost Spirits</span></h1>
    <div class="main-actions">
      ${btn('start', label, 'play', 'primary play-button')}
      ${btn('levels', 'Levels', 'map', 'dark levels-button')}
    </div>
  </div>
  ${btn('book', 'Wish book', 'book', 'dark wish-button')}
  ${fresh ? '' : '<div class="home-score">' + sumBar() + '</div>'}`,
      '[data-act=start]',
    );
  }
  function panel(title, html) {
    const corners =
      '<span class="corners-flower">' +
      icon('flower') +
      icon('flower') +
      icon('flower') +
      icon('flower') +
      '</span>';
    return (
      '<div class="overlay"><section class="paper">' +
      corners +
      '<h2>' +
      title +
      '</h2>' +
      html +
      '</section></div>'
    );
  }
  function pause() {
    if (s.mode === 'won') {
      result();
      return;
    }
    render(
      'pause',
      panel(
        'Paused',
        `
  <p class="sub">Level ${s.level.num} · ${s.level.name}</p>
  <div class="stack">${btn('resume', 'Resume', 'play', 'primary')}${btn('restart', 'Restart level', 'retry')}${btn('levels', 'Levels', 'map')}</div>
  <div class="row">${circle('home', 'Home', 'home')}${circle('help', 'How to play', 'help')}${circle('settings', 'Settings', 'gear')}</div>`,
      ),
    );
  }
  function options() {
    const opts = [
      ['music', 'Music'],
      ['sfx', 'Sound effects'],
      ['reduced', 'Reduce motion'],
    ];
    const settings = opts
      .map(
        ([k, label]) =>
          '<button class="toggle" data-act="toggle-' +
          k +
          '" role="switch" aria-checked="' +
          !!profile[k] +
          '"><span>' +
          label +
          '</span><strong>' +
          (profile[k] ? 'On' : 'Off') +
          '</strong></button>',
      )
      .join('');
    render(
      'settings',
      panel(
        'Settings',
        settings +
          '<p class="muted" id="audio-note">' +
          (!P.audioEnabled ? 'Sound is muted by YouTube.' : '') +
          '</p>' +
          btn('back', 'Done', 'check', 'primary'),
      ),
    );
  }
  function help() {
    render(
      'help',
      panel(
        'How to play',
        `
   <div class="instructions">
   <p>${icon('play')}<span>Drag down and left anywhere, then release to leap. A check marks a safe landing.</span></p>
   <p>${icon('letter')}<span>Land on each lantern in order, then reach the red gate to recover a wish.</span></p>
   <p>${icon('flower')}<span>Collect three blossoms in one run. Miss a jump and you’ll return to the last lantern.</span></p>
   <p>${icon('hint')}<span>Need a hand? Choose Hint to line up a jump, then Launch when the path is clear.</span></p>
   </div>
   <p class="keys">Arrow keys aim · Space launches · Esc pauses</p>
   ${btn('back', 'Got it', 'check', 'primary')}`,
      ),
    );
  }
  function map() {
    s = null;
    A.track('spring');
    backdrop(worldArt[mapPage]);
    const cards = E.levels
      .slice(mapPage * 5, mapPage * 5 + 5)
      .map((l, j) => {
        const val = profile.best[l.num - 1],
          locked = l.num > next();
        const label =
          'Level ' +
          l.num +
          ', ' +
          l.name +
          (locked ? ', locked' : val >= 0 ? ', ' + val + ' blossoms' : '');
        return `<button data-act="level-${l.num}" class="node ${l.num === current() ? 'now' : ''} ${val >= 0 ? 'done' : ''}" aria-label="${label}" title="${l.name}" ${locked ? 'disabled' : ''}>
    <span class="seal">${locked ? icon('lock') : l.num}</span>
    <span class="tiny">${locked ? pad(l.num) : flowers(val)}</span></button>`;
      })
      .join('');
    render(
      'levels',
      `<div class="topleft">${circle('home', 'Home', 'home')}</div>
    <div class="topright">${sumBar()}</div>
    <section class="atlas">
      <div class="heading"><small>World ${pad(mapPage + 1)} / 05</small><h2>${worlds[mapPage]}</h2></div>
      <div class="nodes">${cards}</div>
      <div class="pages">${circle('worldPrev', 'Previous world', 'prev', mapPage ? '' : 'disabled')}
       <div class="pips">${worlds.map((_, i) => '<i class="' + (i === mapPage ? 'on' : '') + '"></i>').join('')}</div>
       ${circle('worldNext', 'Next world', 'next', mapPage < 4 ? '' : 'disabled')}</div>
    </section>`,
      mapPage === Math.floor((current() - 1) / 5)
        ? '.node.now:not(:disabled)'
        : '.node:not(:disabled), .pages button:not(:disabled)',
    );
  }
  function book() {
    s = null;
    A.track('spring');
    backdrop(worldArt[bookPage]);
    const start = bookPage * 5;
    const medals = [
      ['First wish', count() > 0],
      ['Perfect flight', profile.clean.some(Boolean)],
      ['All 75 blooms', score() === 75],
    ];
    const rows = wishing
      .slice(start, start + 5)
      .map(([person, msg], i) => {
        const n = start + i,
          b = profile.best[n];
        return (
          '<li><b>' +
          pad(n + 1) +
          '</b><div>' +
          (b < 0 ? 'Sealed wish' : '<strong>' + person + '</strong> · ' + msg) +
          '</div>' +
          (b < 0 ? icon('lock') : '<span class="tiny">' + flowers(b) + '</span>') +
          '</li>'
        );
      })
      .join('');
    render(
      'book',
      panel(
        'Wish book',
        `
    <div class="medals">${medals.map(([label, yes]) => '<span class="' + (yes ? 'awarded' : '') + '">' + icon(yes ? 'medal' : 'lock') + label + '</span>').join('')}</div>
    <div class="book-page">${circle('bookPrev', 'Previous page', 'prev', bookPage ? '' : 'disabled')}<strong>${worlds[bookPage]}</strong>${circle('bookNext', 'Next page', 'next', bookPage === 4 ? 'disabled' : '')}</div>
    <ol>${rows}</ol>
    <div class="row">${circle('home', 'Home', 'home')}${btn('read', 'Read story', 'book', 'dark', count() < Math.max(1, bookPage * 5) ? 'disabled' : '')}${circle('levels', 'Levels', 'map')}</div>`,
      ),
    );
  }
  function story(n, repeat = false) {
    storyKey = n;
    storyPage = 0;
    revisit = repeat;
    if (n === 26) A.track('finale');
    drawPage();
  }
  function drawPage() {
    const [image, who, msg] = stories[storyKey][storyPage];
    backdrop(image);
    back.dataset.shot = image;
    const finalPage = storyPage === stories[storyKey].length - 1;
    if (image === 'journey3') A.play('bell');
    render(
      'story',
      `
   <div class="topright">${btn('skip', revisit ? 'Back to book' : 'Skip', 'next', 'dark')}</div>
   <div class="dialogue">
    <div><span class="speaker">${who}</span><p>${msg}</p></div>
    ${btn('advance', !finalPage ? 'Next' : revisit ? ((storyKey === 21 && count() === 25) || (storyKey === 25 && profile.ending) ? 'Next' : 'Back') : storyKey === 26 ? 'Finish' : 'Play', finalPage && !revisit && storyKey !== 26 ? 'play' : 'next', 'primary')}
   </div>`,
      '[data-act=advance]',
    );
  }
  function storyEnd(skip = false) {
    if (revisit && !skip && storyKey === 21 && count() === 25) {
      story(25, true);
      return;
    }
    if (revisit && !skip && storyKey === 25 && profile.ending) {
      story(26, true);
      return;
    }
    if (revisit) {
      book();
      return;
    }
    if (storyKey === 26) {
      ending();
      return;
    }
    if (storyKey === 1) profile.intro = true;
    begin(storyKey);
  }
  function choose(n) {
    if (n < 1 || n > 25 || n > next()) return;
    A.track('spring');
    if (
      stories[n] &&
      profile.best[n - 1] < 0 &&
      profile.run?.num !== n &&
      !(n === 1 && profile.intro)
    )
      story(n);
    else begin(n);
  }
  function checkpoint() {
    // Keep the unfinished campaign checkpoint when revisiting a solved level.
    if (
      profile.run &&
      profile.run.num !== s.level.num &&
      profile.best[profile.run.num - 1] < 0 &&
      profile.best[s.level.num - 1] >= 0
    )
      return;
    profile.run = {
      num: s.level.num,
      checkpoint: s.checkpoint,
      mask: s.mode === 'flight' ? s.startMask : s.mask,
      attempts: s.attempts,
      misses: s.misses,
    };
    save();
  }
  function begin(n, reset = false) {
    s = E.create(n);
    const r = profile.run;
    if (!reset && r?.num === n && r.checkpoint < s.level.points.length - 1) {
      Object.assign(s, {
        checkpoint: r.checkpoint,
        mask: r.mask,
        attempts: r.attempts,
        misses: r.misses,
      });
      E.step(s);
    }
    tip = '';
    tipUntil = 0;
    overview = false;
    acc = 0;
    boardClock = 0;
    finishedAt = null;
    R.reset();
    checkpoint();
    gameplay();
  }
  function gameplay() {
    backdrop(worldArt[s.level.world]);
    render(
      'game',
      `
    <div class="hud">
     <div class="stage"><b>${pad(s.level.num)}</b><span>${s.level.name}</span></div>
     <div id="flowers" class="counter"></div>
     ${circle('restart', 'Restart level', 'retry')}${circle('pause', 'Pause', 'pause')}
    </div>
    <div class="flight-route" aria-hidden="true"><strong>${s.level.name}</strong><div id="route"></div></div>
    <div class="lower">
     ${circle('overview', overview ? 'Follow Koma' : 'Show full level', overview ? 'focus' : 'view')}
     <div id="tip" role="status"></div>
     ${btn('hint', 'Hint', 'hint', 'dark')}
    </div>`,
    );
    field.tabIndex = 0;
    field.removeAttribute('aria-hidden');
    field.setAttribute(
      'aria-label',
      'Level ' + s.level.num + '. Arrow keys to aim. Space to jump.',
    );
    if (keyboard) field.focus({ preventScroll: true });
    updateHud();
  }
  const tooFar = 'Too far! Try a shorter pull.';
  function instruction(shot) {
    if (s.mode === 'won') return 'Wish found!';
    if (s.overshoot || (!assisting && shot?.overshoot)) return tooFar;
    if (s.mode === 'miss') return 'Try again!';
    if (assisting) return 'Launch when the check appears.';
    if (!pull && seconds < tipUntil) return tip;
    if (pull && keyboard) return 'Arrows to aim · Space to jump';
    if (s.mode === 'flight' || pull) return '';
    if (s.level.num === 1)
      return (
        [
          'Drag down and left, then release.',
          'Jump to the next lantern.',
          'Reach the letter at the red gate.',
        ][s.checkpoint] || 'Reach the gate.'
      );
    const hints = {
      2: 'Catch all three golden blossoms.',
      3: 'Stay clear of the thorns.',
      6: 'Ride the green updraft.',
      11: 'Time your jump to the lantern.',
      16: 'Leap into the first mirror.',
      25: 'One last wish. Bring it home.',
    };
    if (s.misses > 1) return 'Try Hint to line up a jump.';
    return !s.attempts ? hints[s.level.num] || '' : '';
  }
  function updateHud(shot) {
    const f = $('flowers'),
      b = screen.querySelector('[data-act=hint]');
    if (!f) return;
    const route = $('route');
    if (route.dataset.point !== String(s.checkpoint)) {
      route.dataset.point = s.checkpoint;
      route.innerHTML =
        s.level.points
          .slice(0, -1)
          .map(
            (_, i) =>
              '<i class="' +
              (i === s.checkpoint ? 'now' : i < s.checkpoint ? 'past' : '') +
              '"></i><em></em>',
          )
          .join('') + icon('letter');
    }
    if (f.dataset.mask !== String(s.mask)) {
      f.dataset.mask = s.mask;
      f.innerHTML = flowers(s.mask, true);
      f.setAttribute('aria-label', blossoms(s.mask) + ' of 3 blossoms');
    }
    if (b.dataset.armed !== String(assisting)) {
      b.dataset.armed = assisting;
      b.innerHTML =
        icon(assisting ? 'play' : 'hint') + '<span>' + (assisting ? 'Launch' : 'Hint') + '</span>';
      b.className = assisting ? 'primary' : 'dark';
    }
    b.disabled = s.mode !== 'rest';
    const msg = instruction(shot);
    if ($('tip').textContent !== msg) $('tip').textContent = msg;
  }
  function complete() {
    const i = s.level.num - 1,
      val = blossoms(s.mask);
    profile.best[i] = Math.max(val, profile.best[i]);
    profile.clean[i] = profile.clean[i] || s.misses === 0;
    if (profile.run?.num === s.level.num) profile.run = null;
    finishedAt = seconds;
    save();
  }
  function result() {
    const n = s.level.num,
      i = n - 1,
      total = blossoms(s.mask),
      [who, msg] = wishing[i];
    render(
      'result',
      panel(
        'Wish found!',
        `
    <div class="wish-result">
     <small>Wish ${pad(n)} / 25 · ${who}</small>
     <blockquote>“${msg}”</blockquote>
     <div class="earned" aria-label="${total} of 3 blossoms">${flowers(total)}</div>
     <span class="performance">${s.misses === 0 ? 'Perfect flight' : s.attempts + ' jumps'} · ${score()} / 75 blossoms</span>
    </div>
    <div class="row">${circle('levels', 'Levels', 'map')}${btn('next', n === 25 ? 'Ring the bell' : 'Next level', 'next', 'primary')}${circle('restart', 'Play again', 'retry')}</div>`,
      ),
      '[data-act=next]',
    );
  }
  function ending() {
    profile.ending = true;
    save();
    backdrop('ending3');
    render(
      'ending',
      panel(
        'The final bell',
        `
    <p>All 25 levels complete. Mio’s train is on its way.</p>
    <div class="completion">${sumBar()}</div>
    <p>${score() === 75 ? 'Every blossom is yours!' : 'Replay levels to find the remaining blossoms.'}</p>
    <div class="row">${circle('home', 'Home', 'home')}${btn('book', 'Wish book', 'book', 'primary')}${circle('levels', 'Replay levels', 'map')}</div>`,
      ),
    );
  }
  function act(id) {
    if (P.paused || !profile) return;
    A.unlock(profile);
    A.play(['book', 'read', 'advance'].includes(id) ? 'paper' : 'tap');
    const [kind, num] = id.split('-');
    switch (kind) {
      case 'start':
        if (profile.run || next() <= 25) choose(current());
        else if (!profile.ending) story(26);
        else choose(1);
        break;
      case 'home':
        home();
        break;
      case 'level':
        choose(Number(num));
        break;
      case 'levels':
        mapPage = s?.level.world ?? Math.floor((current() - 1) / 5);
        map();
        break;
      case 'book':
        bookPage = Math.max(0, Math.floor((count() - 1) / 5));
        book();
        break;
      case 'bookPrev':
      case 'bookNext':
        bookPage += id === 'bookNext' ? 1 : -1;
        book();
        break;
      case 'read':
        story(bookPage * 5 + 1, true);
        break;
      case 'worldPrev':
      case 'worldNext':
        mapPage += id === 'worldNext' ? 1 : -1;
        map();
        break;
      case 'settings':
        returnTo = view;
        options();
        break;
      case 'help':
        returnTo = view;
        help();
        break;
      case 'back':
        if (returnTo === 'pause') pause();
        else home();
        break;
      case 'toggle':
        profile[num] = !profile[num];
        save();
        A.unlock(profile);
        A.sync();
        options();
        if (keyboard) screen.querySelector('[data-act="' + id + '"]').focus();
        break;
      case 'advance':
        if (storyPage + 1 < stories[storyKey].length) {
          storyPage++;
          drawPage();
        } else storyEnd();
        break;
      case 'skip':
        storyEnd(true);
        break;
      case 'next':
        if (s.level.num === 25) story(26);
        else choose(s.level.num + 1);
        break;
      case 'restart':
        begin(s.level.num, true);
        break;
      case 'pause':
        pause();
        break;
      case 'resume':
        gameplay();
        break;
      case 'overview': {
        overview = !overview;
        R.resize();
        const b = screen.querySelector('[data-act=overview]');
        b.innerHTML = icon(overview ? 'focus' : 'view');
        b.setAttribute('aria-label', overview ? 'Follow Koma' : 'Show full level');
        b.title = b.getAttribute('aria-label');
        break;
      }
      case 'hint':
        if (assisting) {
          const shot = guide();
          if (shot.type === 'land' || shot.type === 'win') shoot();
        } else {
          pull = E.hint(s);
          assisting = true;
          updateHud();
        }
        break;
    }
  }
  screen.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && screen.contains(b) && !b.disabled) act(b.dataset.act);
  });
  function setPull(dx, dy) {
    const m = Math.max(1, Math.hypot(dx, dy) / E.maxPull);
    pull = [dx / m, dy / m];
  }
  function guide() {
    // While a hint is held, a moving lantern can turn a good arc into a
    // miss or carry it past a blossom. Keep the displayed aim and launch in sync.
    const shot = E.preview(s, ...pull);
    if (!assisting) return shot;
    const next = s.level.points[s.checkpoint + 1];
    const moving = s.level.points[s.checkpoint][2] || next[2];
    if (
      moving &&
      (shot.type === 'miss' ||
        (shot.mask === s.mask &&
          s.level.tokens.some(([x], i) => x > s.x && x < next[0] && !(s.mask & (1 << i)))))
    ) {
      pull = E.hint(s);
      return E.preview(s, ...pull);
    }
    return shot;
  }
  function shoot() {
    if (pull && s.mode === 'rest') E.launch(s, ...pull);
    cancel();
    tipUntil = 0;
    updateHud();
  }
  function move(e) {
    if (!pointer || e.pointerId !== pointer.id || P.paused) return;
    setPull((e.clientX - pointer.x) * pointer.factor, (e.clientY - pointer.y) * pointer.factor);
  }
  document.addEventListener(
    'pointerdown',
    () => {
      keyboard = false;
    },
    { capture: true },
  );
  field.addEventListener('pointerdown', (e) => {
    if (
      view !== 'game' ||
      P.paused ||
      s.mode !== 'rest' ||
      !e.isPrimary ||
      e.button !== 0 ||
      pointer
    )
      return;
    A.unlock(profile);
    cancel();
    field.setPointerCapture(e.pointerId);
    pointer = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      factor: E.maxPull / Math.max(68, Math.min(200, innerWidth * 0.31, innerHeight * 0.34)),
    };
    move(e);
  });
  field.addEventListener('pointermove', move);
  field.addEventListener('pointerup', (e) => {
    if (e.pointerId === pointer?.id && !P.paused) {
      move(e);
      shoot();
    }
  });
  for (const event of ['pointercancel', 'lostpointercapture'])
    field.addEventListener(event, (e) => {
      if (pointer?.id === e.pointerId) cancel();
    });
  document.addEventListener('keydown', (e) => {
    if (!booted || P.paused || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      return;
    }
    keyboard = true;
    if (e.key === 'Escape') {
      if (e.repeat) return;
      if (view === 'game') {
        if (pull) cancel();
        else pause();
      } else if (view === 'pause') gameplay();
      else if (view === 'levels' || view === 'book') home();
      else if (view === 'help' || view === 'settings') act('back');
      else if (view === 'story') storyEnd(true);
      else if (view === 'result' || view === 'ending') act('levels');
      return;
    }
    if (view === 'game') {
      if (e.key.toLowerCase() === 'p') {
        if (!e.repeat) pause();
        return;
      }
      if (s.mode !== 'rest' || pointer) return;
      if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        field.focus({ preventScroll: true });
        assisting = false;
        if (!pull) pull = [-78, 118];
        const d = e.shiftKey ? 1 : 4;
        setPull(
          pull[0] + (e.key === 'ArrowRight' ? -d : e.key === 'ArrowLeft' ? d : 0),
          pull[1] + (e.key === 'ArrowUp' ? d : e.key === 'ArrowDown' ? -d : 0),
        );
      }
      if (e.key === ' ' || e.key === 'Enter') {
        if (document.activeElement?.tagName === 'BUTTON') return;
        e.preventDefault();
        A.unlock(profile);
        if (!pull) {
          pull = [-78, 118];
          field.focus({ preventScroll: true });
        } else shoot();
      }
    } else if (
      (e.key === 'Enter' || e.key === ' ') &&
      !e.repeat &&
      document.activeElement?.tagName !== 'BUTTON'
    ) {
      e.preventDefault();
      const first = screen.querySelector('.primary:not(:disabled),.node.now');
      if (first) first.click();
    }
  });
  function tick() {
    const events = E.step(s);
    for (let e of events) {
      R.emit(e);
      if (['miss', 'jump', 'win', 'land', 'token', 'portal'].includes(e.type))
        A.play(e.type, e.type === 'token' ? 1 + e.index * 0.12 : 1);
      if (e.type === 'win') complete();
      else if (e.type === 'land' || e.type === 'miss') {
        if (e.type === 'miss') tip = s.overshoot ? tooFar : 'Try a longer or shorter pull.';
        checkpoint();
      } else if (e.type === 'respawn') {
        tipUntil = seconds + 1.9;
      }
    }
  }
  function draw(delta) {
    const playing = view === 'game';
    let shot;
    if (playing) {
      acc += delta;
      while (acc + 1e-9 >= E.dt && s.mode !== 'won') {
        tick();
        acc -= E.dt;
      }
      if (finishedAt !== null && seconds - finishedAt > 0.84) result();
      else {
        if (pull && s.mode === 'rest') shot = guide();
        updateHud(shot);
      }
    }
    const board = s && ['game', 'pause', 'result', 'help', 'settings'].includes(view);
    if (playing) boardClock += delta;
    R.draw(board ? boardClock : seconds, delta, {
      state: board ? s : null,
      reduce: profile.reduced,
      world: board ? s.level.world : view === 'levels' ? mapPage : 0,
      overview,
      pull,
      shot,
    });
  }
  function frame(now) {
    if (P.paused || !booted) return;
    let delta = last ? Math.min(0.075, Math.max(0, (now - last) / 1000)) : 0;
    last = now;
    seconds += delta;
    if (toastUntil && seconds >= toastUntil) {
      $('notice').textContent = '';
      toastUntil = 0;
    }
    if (
      ['game', 'home', 'story', 'levels'].includes(view) ||
      view !== frame.lastView ||
      frame.redraw
    )
      draw(delta);
    frame.lastView = view;
    frame.redraw = false;
    raf = requestAnimationFrame(frame);
  }
  function resize() {
    if (P.paused) return;
    R.resize();
    frame.redraw = true;
  }
  window.addEventListener('resize', resize);
  window.addEventListener('error', () => P.report());
  function pauseApp() {
    cancelAnimationFrame(raf);
    cancel();
    A.sync();
    app.classList.add('sleep');
    app.setAttribute('inert', '');
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }
  function resumeApp() {
    if (init.waiting) {
      init.waiting();
      init.waiting = null;
    }
    app.removeAttribute('inert');
    app.classList.remove('sleep');
    resize();
    last = 0;
    A.sync();
    if (booted) {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    }
  }
  function imageReady(name) {
    const img = new Image();
    img.src = source(name);
    return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
  }
  async function init() {
    const loaded = P.boot({
      onPause: pauseApp,
      onResume: resumeApp,
      onIssue: notice,
      onAudio(enabled) {
        A.sync();
        if ($('audio-note'))
          $('audio-note').textContent = enabled ? '' : 'Sound is muted by YouTube.';
      },
    });
    [profile] = await Promise.all([
      loaded,
      imageReady(innerWidth <= innerHeight ? 'portrait' : 'key'),
      document.fonts?.ready,
    ]);
    if (P.paused)
      await new Promise((resolve) => {
        init.waiting = resolve;
      });
    home();
    booted = true;
    resize();
    draw(0);
    P.ready();
    raf = requestAnimationFrame(frame);
  }
  init().catch(() => {
    P.report();
    screen.innerHTML = '<div class="loading">Couldn’t start the game. Please reload.</div>';
  });
})();
