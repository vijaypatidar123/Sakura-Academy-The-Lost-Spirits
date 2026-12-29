// Sakura Academy • deterministic world simulation, in 1600 x 900 design units.
// The renderer and the aim guide share the same tick and collision rules.
(() => {
  'use strict';

  const dt = 1 / 120;
  const minPull = 12,
    maxPull = 170;
  const gravity = 1320,
    speed = 5.68,
    lift = 425;
  const retryTicks = 48;
  const landingRadius = 83;
  const levels = [];

  // Points are fox centers [x, y, optional vertical amplitude, frequency, phase].
  // The last point is the gate. Hazards stack downwards in steps of 75.
  // Each updraft is [x, bottom, height]. The two mirrors are [entry, exit].
  function level(name, points, tokens, hazards = [], gusts = [], portals = []) {
    const num = levels.length + 1;
    levels.push({
      num,
      world: Math.floor((num - 1) / 5),
      name,
      points,
      tokens,
      hazards,
      gusts,
      portals,
    });
  }

  // World 1 · Sakura Academy
  level(
    'First Flight',
    [
      [205, 573],
      [615, 409],
      [1010, 553],
      [1370, 357],
    ],
    [
      [410, 342],
      [815, 326],
      [1180, 315],
    ],
  );
  level(
    'After School',
    [
      [185, 351],
      [565, 558],
      [971, 388],
      [1405, 538],
    ],
    [
      [352, 288],
      [764, 302],
      [1167, 262],
    ],
  );
  level(
    'The Long Steps',
    [
      [160, 601],
      [460, 506],
      [774, 394],
      [1070, 499],
      [1400, 348],
    ],
    [
      [315, 401],
      [614, 312],
      [1215, 304],
    ],
    [[912, 546, 3]],
  );
  level(
    'Prickly Company',
    [
      [175, 546],
      [640, 481],
      [977, 568],
      [1410, 470],
    ],
    [
      [390, 276],
      [806, 372],
      [1180, 248],
    ],
    [
      [397, 418, 5],
      [1175, 416, 4],
    ],
  );
  level(
    'The Rooftop Race',
    [
      [165, 370],
      [464, 531],
      [807, 370],
      [1095, 561],
      [1410, 442],
    ],
    [
      [310, 278],
      [634, 256],
      [1223, 301],
    ],
    [
      [639, 433, 4],
      [942, 207, 1],
      [1236, 457, 4],
    ],
  );

  // World 2 · Bamboo Forest
  level(
    'A Breath of Spring',
    [
      [182, 575],
      [732, 354],
      [1082, 554],
      [1405, 385],
    ],
    [
      [460, 417],
      [891, 287],
      [1213, 345],
    ],
    [[569, 456, 4]],
    [[413, 721, 490]],
  );
  level(
    'The Red Bridge',
    [
      [192, 420],
      [510, 586],
      [1050, 317],
      [1380, 520],
    ],
    [
      [344, 325],
      [790, 388],
      [1180, 252],
    ],
    [[884, 470, 4]],
    [[741, 710, 500]],
  );
  level(
    'Over the Hedge',
    [
      [168, 519],
      [553, 594],
      [905, 577],
      [1400, 378],
    ],
    [
      [363, 299],
      [735, 488],
      [1142, 310],
    ],
    [
      [352, 434, 5],
      [734, 176, 3],
      [1168, 464, 4],
    ],
    [[1092, 710, 493]],
  );
  level(
    'Twin Breezes',
    [
      [155, 575],
      [630, 389],
      [915, 578],
      [1410, 392],
    ],
    [
      [375, 382],
      [765, 349],
      [1140, 359],
    ],
    [
      [477, 469, 4],
      [765, 155, 2],
      [1252, 451, 4],
    ],
    [
      [352, 733, 487],
      [1116, 730, 490],
    ],
  );
  level(
    'The Bamboo Crown',
    [
      [179, 585],
      [593, 373],
      [866, 537],
      [1130, 553],
      [1414, 327],
    ],
    [
      [405, 314],
      [736, 295],
      [997, 339],
    ],
    [
      [451, 478, 4],
      [730, 482, 4],
      [988, 163, 2],
      [988, 450, 5],
    ],
    [[342, 700, 488]],
  );

  // World 3 · Sky Islands
  level(
    'Cloud Ferry',
    [
      [187, 546],
      [586, 411, 66, 1.42, 0],
      [1006, 539],
      [1399, 404],
    ],
    [
      [391, 317],
      [810, 285],
      [1197, 312],
    ],
  );
  level(
    'Sky Steps',
    [
      [168, 420],
      [507, 545, 50, 1.5, 0.5],
      [868, 382],
      [1127, 508, 75, 1.76, 2],
      [1418, 375],
    ],
    [
      [333, 315],
      [675, 294],
      [1246, 318],
    ],
    [
      [677, 458, 4],
      [974, 175, 2],
    ],
  );
  level(
    'On the Wing',
    [
      [175, 592],
      [554, 427, 97, 1.65, 1.6],
      [964, 455, 111, 1.85, 3.2],
      [1380, 329],
    ],
    [
      [355, 337],
      [754, 283],
      [1145, 252],
    ],
    [[756, 476, 4]],
  );
  level(
    'A Higher Tide',
    [
      [160, 570],
      [668, 401, 101, 1.92, 0.9],
      [1005, 502, 78, 1.8, 2.9],
      [1405, 488],
    ],
    [
      [392, 385],
      [834, 336],
      [1208, 292],
    ],
    [
      [505, 462, 5],
      [835, 163, 2],
      [1200, 423, 5],
    ],
    [[376, 692, 465]],
  );
  level(
    'Storm Crossing',
    [
      [167, 400],
      [513, 481, 103, 1.81, 1.6],
      [795, 450, 88, 2.16, 4.1],
      [1088, 478, 111, 1.72, 0.4],
      [1404, 355],
    ],
    [
      [335, 290],
      [657, 297],
      [1222, 249],
    ],
    [
      [334, 424, 5],
      [647, 441, 4],
      [945, 187, 2],
      [945, 488, 4],
      [1241, 403, 5],
    ],
  );

  // World 4 · Moonlight Village
  level(
    'Through the Glass',
    [
      [170, 536],
      [728, 504],
      [1058, 405],
      [1407, 537],
    ],
    [
      [240, 420],
      [888, 305],
      [1212, 291],
    ],
    [[458, 157, 9]],
    [],
    [
      [331, 373],
      [590, 339],
    ],
  );
  level(
    'Firefly Alley',
    [
      [155, 409],
      [489, 573],
      [827, 482],
      [1407, 374],
    ],
    [
      [307, 412],
      [654, 344],
      [883, 374],
    ],
    [
      [316, 175, 3],
      [647, 473, 4],
      [1108, 160, 9],
    ],
    [],
    [
      [977, 316],
      [1242, 282],
    ],
  );
  level(
    'The Secret Path',
    [
      [162, 581],
      [532, 521],
      [1095, 398],
      [1407, 517],
    ],
    [
      [352, 307],
      [589, 368],
      [1230, 428],
    ],
    [
      [355, 449, 4],
      [815, 161, 9],
      [1225, 170, 3],
    ],
    [],
    [
      [689, 274],
      [943, 353],
    ],
  );
  level(
    'Midnight Mirrors',
    [
      [200, 574],
      [521, 368],
      [1080, 543, 55, 1.4, 1.5],
      [1385, 329],
    ],
    [
      [338, 324],
      [604, 221],
      [1212, 266],
    ],
    [[804, 161, 9]],
    [],
    [
      [675, 318],
      [937, 424],
    ],
  );
  level(
    'Lantern Festival',
    [
      [162, 585],
      [720, 465, 80, 1.52, 2],
      [1049, 568],
      [1400, 401],
    ],
    [
      [217, 458],
      [869, 343],
      [1202, 244],
    ],
    [
      [442, 156, 9],
      [870, 165, 2],
      [870, 464, 4],
      [1200, 422, 5],
    ],
    [],
    [
      [311, 388],
      [574, 315],
    ],
  );

  // World 5 · Celestial Castle
  level(
    'Castle Approach',
    [
      [152, 585],
      [647, 404, 93, 1.91, 1],
      [949, 513, 74, 1.78, 3.2],
      [1401, 351],
    ],
    [
      [387, 329],
      [803, 316],
      [1156, 316],
    ],
    [
      [458, 476, 4],
      [810, 165, 2],
      [810, 438, 5],
      [1256, 451, 4],
    ],
    [
      [345, 733, 517],
      [1125, 701, 498],
    ],
  );
  level(
    'The Hidden Stair',
    [
      [159, 536],
      [503, 473, 87, 1.79, 0.5],
      [824, 564],
      [1408, 417],
    ],
    [
      [329, 295],
      [666, 338],
      [911, 399],
    ],
    [
      [334, 435, 5],
      [662, 164, 2],
      [662, 455, 5],
      [1117, 162, 9],
    ],
    [],
    [
      [982, 322],
      [1251, 274],
    ],
  );
  level(
    'The Golden Current',
    [
      [162, 567],
      [737, 477],
      [1054, 586],
      [1405, 322],
    ],
    [
      [233, 410],
      [894, 257],
      [1207, 368],
    ],
    [
      [454, 163, 9],
      [902, 390, 6],
      [1283, 172, 2],
      [1283, 493, 4],
    ],
    [[1186, 721, 532]],
    [
      [325, 352],
      [590, 300],
    ],
  );
  level(
    'The Guardian’s Test',
    [
      [162, 558],
      [556, 472, 109, 1.9, 1.3],
      [1105, 438, 99, 1.66, 4.7],
      [1415, 445],
    ],
    [
      [352, 285],
      [644, 195],
      [1240, 280],
    ],
    [
      [336, 417, 5],
      [828, 155, 9],
      [1258, 166, 2],
      [1258, 424, 5],
    ],
    [],
    [
      [701, 273],
      [958, 317],
    ],
  );
  level(
    'The Final Bell',
    [
      [164, 579],
      [606, 390, 72, 1.79, 2],
      [1081, 517, 69, 1.91, 0.4],
      [1410, 345],
    ],
    [
      [383, 337],
      [679, 222],
      [1233, 283],
    ],
    [
      [459, 168, 2],
      [459, 474, 4],
      [844, 158, 9],
      [1241, 151, 1],
      [1241, 414, 5],
    ],
    [[350, 711, 493]],
    [
      [717, 340],
      [969, 411],
    ],
  );

  function place(level, index, time) {
    const [x, y, amp, w, phase] = level.points[index];
    return [x, amp ? y + amp * Math.sin(time * w + phase) : y];
  }

  function create(num) {
    const level = levels[num - 1];
    if (!Number.isInteger(num) || !level) throw new RangeError('Unknown level');
    const [x, y] = place(level, 0, 0);
    return {
      level,
      x,
      y,
      vx: 0,
      vy: 0,
      mode: 'rest',
      time: 0,
      tick: 0,
      checkpoint: 0,
      mask: 0,
      attempts: 0,
      misses: 0,
      startMask: 0,
      wind: 0,
      jumpTick: 0,
      retryAt: 0,
      overshoot: false,
    };
  }

  function launch(s, dx, dy) {
    if (s.mode !== 'rest' || !Number.isFinite(dx) || !Number.isFinite(dy)) return false;
    const length = Math.hypot(dx, dy);
    if (length < minPull || !Number.isFinite(length)) return false;
    const scale = -speed * Math.min(1, maxPull / length);
    s.vx = dx * scale;
    s.vy = dy * scale;
    s.mode = 'flight';
    s.attempts++;
    s.startMask = s.mask;
    s.jumpTick = s.tick;
    s.wind = 0;
    return true;
  }

  function emit(events, type, s, index) {
    events.push({ type, x: s.x, y: s.y, index });
  }

  function miss(s, events) {
    s.mode = 'miss';
    s.mask = s.startMask;
    s.misses++;
    s.retryAt = s.tick + retryTicks;
    emit(events, 'miss', s);
  }

  function step(s) {
    const events = [];
    if (s.mode === 'won') return events;
    const prevTime = s.time;
    s.time = ++s.tick * dt;
    if (s.mode === 'miss' && s.tick >= s.retryAt) {
      s.mode = 'rest';
      s.overshoot = false;
      s.vx = s.vy = 0;
      [s.x, s.y] = place(s.level, s.checkpoint, s.time);
      emit(events, 'respawn', s, s.checkpoint);
    }
    if (s.mode === 'rest') {
      [s.x, s.y] = place(s.level, s.checkpoint, s.time);
    } else if (s.mode === 'flight') {
      fly(s, prevTime, events);
    }
    return events;
  }

  function fly(s, prevTime, events) {
    const { points, hazards, gusts, portals, tokens } = s.level;
    if (s.tick === s.jumpTick + 1) emit(events, 'jump', s);
    let prevX = s.x,
      prevY = s.y;

    // Uniform gravity, plus a velocity-dependent force. Crossing the entire
    // wind column adds the same upward impulse even for a very fast jump.
    let ay = gravity;
    for (let i = 0; i < gusts.length; i++) {
      const [x, bottom, height] = gusts[i];
      if (Math.abs(s.x - x) < 88 && s.y > bottom - height && s.y < bottom) {
        ay -= (lift * Math.abs(s.vx)) / 176;
        if (!(s.wind & (1 << i))) emit(events, 'wind', s, i);
        s.wind |= 1 << i;
      }
    }
    const prevVy = s.vy;
    s.x += s.vx * dt;
    s.y += (prevVy + 0.5 * ay * dt) * dt;
    s.vy += ay * dt;

    if (portals.length) {
      const [[inX, centerY], [outX, outY]] = portals;
      if (prevX < inX && s.x >= inX) {
        // Sample the arc when it crosses the mirror. Keep the remainder of
        // this tick's travel, while the guide marks the exact entry and exit.
        const at = (inX - prevX) / s.vx;
        const inY = prevY + (prevVy + 0.5 * ay * at) * at;
        if (Math.abs(inY - centerY) <= 108) {
          const dx = outX - inX,
            dy = outY - centerY;
          s.x += dx;
          s.y += dy;
          prevX += dx;
          prevY += dy;
          events.push({ type: 'portal', index: 1, x: outX, y: inY + dy, inX, inY });
        }
      }
    }

    if (s.y > 940 || s.y < -48 || s.x < -56 || s.x > 1656) return miss(s, events);
    for (const [x, y, n] of hazards) {
      if (Math.abs(s.x - x) > 53) continue;
      const nearest = Math.max(0, Math.min(n - 1, Math.round((s.y - y) / 75)));
      if ((s.x - x) ** 2 + (s.y - y - nearest * 75) ** 2 <= 53 ** 2) return miss(s, events);
    }
    for (let i = 0; i < tokens.length; i++) {
      if (s.mask & (1 << i)) continue;
      const [x, y] = tokens[i];
      if ((s.x - x) ** 2 + (s.y - y) ** 2 <= 67 ** 2) {
        s.mask |= 1 << i;
        events.push({ type: 'token', x, y, index: i });
      }
    }

    // Only the next stop is active. The gate opens after the last lantern.
    const next = s.checkpoint + 1;
    const [x, y] = place(s.level, next, s.time);
    if (next === points.length - 1) {
      if (Math.abs(x - s.x) <= 99 && Math.abs(y + 13 - s.y) <= 99) {
        s.mode = 'won';
        s.vx = s.vy = 0;
        s.x = x;
        s.y = y + 49;
        emit(events, 'win', s, next);
      }
      return;
    }

    // Check the horizontal position at contact, before rejecting an overshoot.
    // An edge landing can cross both the top and the far edge in a single tick.
    const above = place(s.level, next, prevTime)[1] - prevY;
    const below = s.y - y;
    if (above >= 0 && below >= 0 && above + below > 0) {
      const contactX = prevX + ((s.x - prevX) * above) / (above + below);
      if (Math.abs(contactX - x) <= landingRadius) {
        s.vx = s.vy = 0;
        s.x = x;
        s.y = y;
        s.mode = 'rest';
        s.checkpoint = next;
        emit(events, 'land', s, next);
        return;
      }
    }
    // Horizontal velocity never reverses in flight. End a missed jump here
    // so neither the guide nor the fox travels to a later lantern.
    if (s.x > x + landingRadius) {
      s.overshoot = below < 0;
      miss(s, events);
    }
  }

  function preview(s, dx, dy) {
    const ghost = { ...s };
    const points = [[s.x, s.y]];
    if (!launch(ghost, dx, dy)) return { points, type: 'rest', ticks: 0, mask: s.mask };
    while (ghost.mode === 'flight') {
      const events = step(ghost);
      for (const e of events) {
        if (e.type === 'portal') points.push([e.inX, e.inY], null, [e.x, e.y]);
      }
      if ((ghost.tick - s.tick) % 5 === 0 || ghost.mode !== 'flight')
        points.push([ghost.x, ghost.y]);
    }
    const type = ghost.mode === 'won' ? 'win' : ghost.mode === 'rest' ? 'land' : 'miss';
    const index =
      type === 'win' ? s.level.points.length - 1 : type === 'land' ? ghost.checkpoint : -1;
    return {
      points,
      type,
      index,
      mask: ghost.mask,
      ticks: ghost.tick - s.tick,
      overshoot: ghost.overshoot,
    };
  }

  // Plan only the next leap. Invert the ballistic equation for a range of
  // flight times, folding out any mirror offset and allowing for wind.
  // Always evaluate candidate arcs in the actual collision simulation.
  function hint(s) {
    const { points, portals, gusts } = s.level;
    const next = s.checkpoint + 1;
    let best = null,
      score = -Infinity;
    for (let ticks = 70; ticks <= 202; ticks += 4) {
      const duration = ticks * dt;
      let [x, y] = place(s.level, next, s.time + duration);
      if (next === points.length - 1) y += 24;
      if (portals.length && portals[0][0] > s.x && portals[1][0] < x) {
        x -= portals[1][0] - portals[0][0];
        y -= portals[1][1] - portals[0][1];
      }
      const vx = (x - s.x) / duration;
      let vy = (y - s.y) / duration - (gravity * duration) / 2;
      for (const [cx] of gusts) {
        if (cx > s.x && cx < x) vy += lift * (1 - (cx - s.x) / (x - s.x));
      }
      const k = Math.min(1 / speed, maxPull / Math.hypot(vx, vy));
      const dx = -vx * k,
        dy = -vy * k;
      const trial = preview(s, dx, dy);
      if (trial.index !== next) continue;
      const quality = (trial.mask !== s.mask ? 1000 : 0) - Math.abs(ticks - 118);
      if (quality > score) {
        best = [dx, dy];
        score = quality;
      }
    }
    // A moving target may currently be just outside the launch envelope.
    return best || [-88, 145];
  }

  globalThis.KomaEngine = {
    levels,
    create,
    step,
    launch,
    preview,
    place,
    hint,
    dt,
    minPull,
    maxPull,
  };
})();
