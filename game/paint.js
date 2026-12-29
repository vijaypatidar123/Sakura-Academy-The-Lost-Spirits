'use strict';
window.KomaPaint = (() => {
  const canvas = document.querySelector('#field');
  const c = canvas.getContext('2d');
  let res = 1,
    t = 0;
  const { sin, cos, abs, PI, max, min, floor, round, pow, sqrt } = Math,
    T = 2 * PI,
    cl = (u) => min(1, max(0, u)),
    lerp = (a, b, u) => a + (b - a) * u,
    mod = (a, b) => ((a % b) + b) % b,
    random = (n) => mod(sin(1234.88 * n + 165.91) * 8887.91, 1),
    ease = (x) => cl(x) ** 2 * (3 - 2 * cl(x)),
    fade = (x, l, d = 0.35) => ease(x / d) * ease((l - x) / d),
    out = (x) => 1 - (1 - cl(x)) ** 3;
  const save = () => c.save(),
    restore = () => c.restore(),
    alpha = (a) => (c.globalAlpha *= cl(a)),
    move = (x, y, s = 1, r = 0) => {
      save();
      c.translate(x, y);
      if (r) c.rotate(r);
      if (s !== 1) c.scale(s, s);
    },
    end = () => restore(),
    paint = (f, l, w) => {
      if (f) {
        c.fillStyle = f;
        c.fill();
      }
      if (l) {
        c.strokeStyle = l;
        c.lineWidth = w;
        c.stroke();
      }
    },
    box = (x, y, w, h, f, r = 0, l, z) => {
      c.beginPath();
      if (r && c.roundRect) c.roundRect(x, y, w, h, r);
      else c.rect(x, y, w, h);
      paint(f, l, z);
    },
    oval = (x, y, a, b, f, l, z) => {
      c.beginPath();
      c.ellipse(x, y, a, b, 0, 0, T);
      paint(f, l, z);
    },
    dot = (x, y, r, f, l, z) => oval(x, y, r, r, f, l, z),
    line = (a, f, l, z, closed = true) => {
      c.beginPath();
      for (let i = 0; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]);
      if (closed) c.closePath();
      paint(f, l, z);
    },
    stroke = (a, f, w) => line(a, null, f, w, false),
    gradient = (x, y, X, Y, ...stops) => {
      const g = c.createLinearGradient(x, y, X, Y);
      stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
      return g;
    },
    vgrad = (a, b, ...g) => gradient(0, a, 0, b, ...g),
    shadow = (f = '#08143099', r = 10, x = 0, y = 4) => {
      c.shadowColor = f;
      c.shadowBlur = r * res;
      c.shadowOffsetX = x * res;
      c.shadowOffsetY = y * res;
    },
    unshadow = () => shadow('transparent', 0, 0, 0);
  const white = '#fffdf5',
    gold = '#ffdc80',
    navy = '#172046',
    red = '#e8343d',
    coral = '#ff605c';
  function glow(x, y, r, col, a = 1) {
    save();
    alpha(a);
    let g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col.slice(0, 7) + '00');
    box(x - r, y - r, 2 * r, 2 * r, g);
    end();
  }
  function star(x, y, r, col = '#fffbea', rot = 0) {
    move(x, y, r, rot);
    line([0, -1, 0.18, -0.17, 0.72, 0, 0.18, 0.16, 0, 1, -0.19, 0.16, -0.72, 0, -0.18, -0.17], col);
    end();
  }
  function flower(x, y, r, f = '#ff93a1', l = '#ffdfb0', a = 0) {
    move(x, y, r, a);
    for (let j = 0; j < 5; j++) {
      c.rotate(T / 5);
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-0.62, -0.44, -0.42, -1.13, -0.16, -1);
      c.lineTo(0, -0.83);
      c.lineTo(0.17, -1);
      c.bezierCurveTo(0.54, -1.02, 0.51, -0.4, 0, 0);
      paint(f, l, 0.052);
    }
    dot(0, 0, 0.22, '#ffdc6e');
    end();
  }
  function particles(time, num, mode = 'pink', depth = 1, wind = 1) {
    const size = min(w, h) / 900;
    for (let j = 0; j < num; j++) {
      let n = j + 103 * depth,
        h = random(n + 4.75),
        v = random(11 + n),
        p = random(n + 8.6),
        d = (0.25 + 0.88 * p) * depth,
        tw = n * 7 + time * (1.2 + v * 2),
        x = mod(1900 * h + time * d * wind * (55 + 90 * v) + 50 * sin(tw * 0.6), 1900) - 150,
        y = mod(1150 * v + time * d * (mode === 'gold' ? -60 : 58) + 20 * cos(tw), 1150) - 125;
      x *= w / 1600;
      y *= h / 900;
      d *= size;
      if (mode === 'gold') {
        save();
        alpha(0.5 + 0.45 * sin(tw));
        if (j % 6 === 0) star(x, y, d * 10, '#fff4af', tw * 0.18);
        else dot(x, y, d * 3, '#fff8c1');
        end();
        continue;
      }
      move(x, y, d, tw * 0.64);
      c.scale(0.25 + 0.78 * abs(cos(tw)), 1);
      alpha(0.64 + 0.3 * h);
      c.beginPath();
      c.moveTo(0, 13);
      c.bezierCurveTo(-1, 7, -15, -6, -4, -11);
      c.lineTo(0, -7);
      c.lineTo(3, -12);
      c.bezierCurveTo(14, -6, 5, 11, 0, 13);
      paint(
        mode === 'jade'
          ? h > 0.6
            ? '#caffad'
            : '#5ecc99'
          : h > 0.65
            ? '#fff3ee'
            : h > 0.3
              ? '#ffc4d3'
              : '#ff8eac',
      );
      end();
    }
  }
  function burst(x, y, u, r = 150, seed = 1, n = 26, color = '#ffdd72') {
    if (u < 0 || u >= 1) return;
    save();
    alpha(1 - u * u);
    dot(x, y, r * 0.75 * out(u) + 1, null, '#ffffe5a3', 5 * (1 - u));
    glow(x, y, r * (0.4 + u), '#fffab2', 0.83 * (1 - u));
    for (let j = 0; j < n; j++) {
      let a = random(j + seed) * T,
        d = (0.52 + 0.64 * random(j + 1.61)) * r * out(u);
      let xx = x + cos(a) * d,
        yy = y + sin(a) * d + 65 * u * u;
      if (j % 4 === 0) star(xx, yy, (16 + 10 * random(j)) * (1 - u), white, a + u);
      else dot(xx, yy, (6 + 3 * random(j)) * (1 - u), j % 2 ? color : white);
    }
    end();
  }
  function letter(x, y, s, r = 0, open = false) {
    move(x, y, s, r);
    shadow('#3e0d315a', 11, 0, 7);
    box(-64, -42, 128, 84, '#fff6d9', 4, '#b46548', 2);
    unshadow();
    line([-63, -41, 0, 9, 63, -41, 63, 41, -63, 41], '#ffdfae');
    line([-63, 41, 0, -1, 63, 41], '#fff0ce', '#edbe82', 1.7);
    line([-63, -41, 0, open ? -90 : 10, 63, -41], '#fffbeb', '#bd7848', 1.8);
    if (!open) {
      dot(0, 6, 14, '#b0273d', '#ffe6a0', 2);
      flower(0, 6, 8, '#ffb294', '#ffe2a6');
    }
    end();
  }
  function bell(x, y, s = 1, a = 0) {
    move(x, y, s, a);
    let fg = gradient(-35, 0, 36, 0, '#ae5220', '#ffeb80', '#ffe9a0', '#e89b21', '#9a471b');
    box(-10, -48, 20, 22, fg, 7, '#6f3218', 3);
    dot(0, 0, 35, fg, '#682f21', 3);
    box(-38, -6, 76, 10, fg, 4, '#77351c', 2);
    dot(0, 15, 7, '#562535');
    stroke([0, 15, 0, 33], '#562535', 4);
    oval(-16, -19, 7, 4, '#fff7cd');
    end();
  }
  function fox(x, y, size, angle, fly = 0, press = 0, look = 1) {
    const ink = '#4b2535',
      f = '#fffae9',
      grey = '#c7baca',
      shade = '#e7dcdd',
      verm = '#f33636',
      shadeR = '#b71c35',
      beat = sin(t * 5.6),
      blink = mod(t + 0.12, 3.4) < 0.115;
    move(x, y, size, angle);
    c.scale(look, 1);
    c.translate(0, press * 1.5 + beat * 1.3);
    // Folded tail and four individually jointed paws.
    move(-16, 6, 1, beat * 0.13 - 0.48 * fly);
    line([0, 4, -31, 7, -50, -9, -58, -44, -30, -35, -14, -21, -9, -8], f, ink, 2.5);
    line([-50, -9, -28, -17, -14, -21, -9, -8, 0, 4, -31, 7], shade);
    line([-58, -44, -31, -35, -47, -19], verm, ink, 1.6);
    line([-47, -19, -30, -35, -28, -17], grey);
    stroke([-47, -19, -28, -17, -31, 7], '#937687', 1);
    end();
    for (let side of [-1, 1])
      for (let leg of [-1, 1]) {
        move(leg * 13 + side * 4, 13, 1, -leg * fly * (0.92 + 0.19 * side * sin(t * 18)));
        line([-6, -5, 7, 0, 6, 18, 0, 22, -5, 18], side < 0 ? grey : f, ink, 2);
        line([-6, -5, 0, 22, -5, 18], grey);
        end();
      }
    line([-28, 4, -13, -13, 14, -14, 26, 6, 14, 23, -13, 22, -29, 13], f, ink, 2.5);
    line([-28, 4, -13, -13, -12, 21, -29, 13], shade);
    line([-12, 21, 6, 3, 14, 22], grey);
    line([-12, 21, 22, 16, 14, 23], shade);
    move(5, 3, 1, 0.1 + 0.18 * sin(t * 7));
    line(
      [
        0,
        0,
        -27,
        6 - 6 * fly,
        -44,
        10 + 5 * beat - 14 * fly,
        -39,
        3 - 10 * fly,
        -48,
        -1 - 12 * fly,
        -28,
        -2,
        0,
        -6,
      ],
      verm,
      shadeR,
      1.3,
    );
    end();
    move(11, -12 + press * 4, 1, 0.06 * beat - 0.12 * fly);
    for (let k of [-1, 1]) {
      move(k * 22, -11, 1, k * (0.14 + fly * 0.28 + 0.06 * cos(t * 8 + k)));
      c.scale(k, 1);
      line([-13, 2, 12, -33, 11, 12], f, ink, 2.5);
      line([0.5, -17, 12, -33, 11, -6], verm);
      line([-7, 2, 6, -12, 7, 6], '#ffb9ae');
      end();
    }
    line([-41, 3, -19, -15, 6, -22, 26, -13, 40, 4, 14, 25, -11, 24], f, ink, 2.6);
    line([-41, 3, -8, 3, 14, 25, -11, 24], shade);
    line([-19, -15, 6, -22, -8, 3, -41, 3], '#efe8e6');
    line([40, 4, 14, 25, 26, 2], '#edd2cc');
    for (let i of [-1, 1]) {
      let xx = i === 1 ? 26 : -5;
      if (blink || press > 0.5 || fly > 0.3) {
        c.beginPath();
        c.moveTo(xx - 5, 1);
        c.quadraticCurveTo(xx, -7, xx + 5, 0);
        paint(null, '#331f37', 3);
      } else {
        oval(xx, -1, 3.6, 5.3, '#311f30');
        dot(xx + 1, -3, 1.35, 'white');
      }
      oval(xx, 6, 5.4, 2.25, '#ff9d9d');
    }
    line([9, 3, 17, 3, 13, 7], ink, ink, 1.45);
    if (fly > 0.2) {
      line([7, 9, 18, 9, 13, 16], '#e15a54', ink, 1.4);
    } else stroke([8, 9, 12, 8, 16, 10], ink, 1.4);
    end();
    stroke([-5, 11, 11, 15, 26, 12], shadeR, 5);
    bell(18, 20, 0.225, 0.16 * sin(t * 8));
    end();
  }
  function lantern(x, y, i, live, jump, shift, world) {
    const low = '#781f35',
      rim = '#2a1f40',
      swing = sin(t * 2 + i) * 0.14;
    move(x, y + 49, 1.03);
    let bounce = jump < 0 ? 0 : 13 * sin(jump * 18) * Math.exp(-jump * 5);
    c.translate(0, bounce);
    if (live) glow(0, 55, 140, '#ffbc46', 0.43);
    if (shift) {
      for (let dir of [-1, 1]) {
        let y = 61 + 5 * sin(6 * t);
        stroke(
          [dir * 89 - 9, y + dir * 5, dir * 89, y - dir * 6, dir * 89 + 9, y + dir * 5],
          white,
          5,
        );
      }
    }
    move(0, 116, 1, swing);
    line([-5, 0, 5, 0, 8, 46, 0, 39, -8, 46], red, rim, 2);
    dot(0, 15, 6, gold, '#852d38', 2);
    end();
    let g = gradient(
      -64,
      0,
      64,
      0,
      '#a72043',
      '#ff433f',
      '#ff7553',
      '#ffb263',
      '#ff5c39',
      '#b91b37',
    );
    box(-63, 5, 126, 104, g, 42, rim, 4);
    for (let j = 1; j <= 7; j++) {
      let yy = j * 12 + 7,
        b = 61 - max(0, abs(j - 4) - 2) * 4;
      c.beginPath();
      c.moveTo(-b, yy);
      c.quadraticCurveTo(0, yy + 6, b, yy);
      paint(null, '#8315347d', 1.9);
    }
    box(-39, 105, 78, 13, rim, 5, low, 1.5);
    box(-32, 108, 64, 4, gold, 1);
    box(-74, -4, 148, 17, rim, 6, '#53203c', 2);
    box(-68, -5, 136, 7, live ? '#fffad1' : gold, 4);
    for (let j of [-1, 1]) {
      box(j * 55 - 4, 2, 8, 11, '#bc7329', 2);
    }
    dot(0, 59, 32, '#9f2436', '#ffd985', 3);
    dot(0, 59, 26, '#ff7c4e', '#d83243', 3);
    flower(0, 59, 19, '#fff2c3', '#ffde94', swing);
    if (live) {
      save();
      shadow('#ffeb88', 14, 0, 0);
      stroke([-63, -3, 63, -3], 'white', 5);
      end();
    }
    end();
  }
  function goal(x, y, u) {
    move(x, y);
    let beam = gradient(-20, 0, 20, 0, '#741936', '#da2937', '#ff4a36', '#f7713b', '#911638'),
      ink = '#2b2040';
    glow(0, 0, 174, '#ffcd5b', 0.47 + 0.07 * sin(t * 5));
    for (let sign of [-1, 1]) {
      move(sign * 98, 0);
      box(-13, -107, 26, 226, beam, 2, ink, 3);
      box(-18, 81, 36, 45, ink, 5);
      box(-20, 82, 40, 8, gold, 1);
      box(-16, -94, 32, 13, '#ffbc5c', 3, ink, 2);
      end();
    }
    box(-141, -84, 282, 15, '#ec4334', 2, ink, 3);
    box(-16, -120, 32, 43, '#c3323e', 1, ink, 3);
    line(
      [-160, -129, -69, -115, 66, -115, 160, -129, 139, -99, 60, -93, -58, -93, -139, -99],
      red,
      ink,
      4,
    );
    line(
      [-168, -141, -75, -128, 68, -128, 168, -141, 161, -126, 66, -111, -66, -111, -161, -126],
      ink,
      '#ffc779',
      2,
    );
    for (let i = -1; i <= 1; i += 2) {
      stroke([i * 94, -69, i * 49, -50, 0, -60], '#8f4326', 7);
      stroke([i * 94, -71, i * 49, -52, 0, -62], gold, 3);
    }
    bell(0, -31, 0.68, 0.16 * sin(t * 4) + (u > 0 ? 0.67 * Math.exp(-u) * sin(22 * u) : 0));
    if (u <= 0) {
      let yy = 30 + 8 * sin(t * 3);
      glow(0, yy, 100, '#ffeb67', 0.81);
      letter(0, yy, 0.77, 0.12 * sin(t * 3));
      for (let j = 0; j < 4; j++)
        star(66 * cos(t * 2 + j * 2.6), yy + 48 * sin(t * 2 + j * 2.6), 7 + 5 * cos(j + t * 4));
    }
    box(-141, 104, 282, 17, ink, 5, '#862d2e', 3);
    box(-131, 106, 262, 4, gold, 1);
    box(-110, 120, 220, 14, '#c63835', 4, ink, 3);
    if (u > 0) {
      burst(0, 18, u / 1.3, 258, 8, 55);
      if (u > 0.45) {
        let yy = 50 - 92 * out((u - 0.45) / 0.6);
        star(-43, yy, 18, '#fff5b9');
        star(43, yy, 18, '#fff5b9');
      }
    }
    end();
  }
  function gust(x, bottom, height) {
    move(x, bottom);
    box(-88, -height, 176, height, vgrad(-height, 0, '#63ffc400', '#76ffdd66', '#0bd7b8b0'), 25);
    for (let i = 0; i < 19; i++) {
      let v = mod(t * 1.05 + i * 0.338, 1);
      save();
      alpha(0.82 * sin(v * PI));
      let d = -75 + random(i * 9.2) * 150 + 6 * sin(t * 4 + i);
      stroke([d, -v * height, d, -v * height + 10 + 36 * random(i)], '#baffef', 2 + 2 * random(i));
      end();
    }
    for (let j = 0; j < 3; j++) {
      let yy = -45 - j * 34 - mod(t * 55, 34);
      save();
      alpha(1 - j * 0.2);
      stroke([-27, yy, 0, yy - 14, 27, yy], '#f3fff4', 7);
      end();
    }
    oval(0, 0, 90, 18, '#097885', '#92fff1', 4);
    oval(0, 0, 71, 8, '#89fcdd');
    end();
  }
  function gate(x, y, dir, du) {
    move(x, y);
    glow(0, 0, 141, '#bf61ff', 0.62);
    c.scale(0.64, 1);
    for (let i = 0; i < 4; i++) {
      move(0, 0, 1, t * dir + i * 0.7);
      let r = 91 + i * 4;
      dot(0, 0, r, i === 0 ? '#481879d9' : null, i % 2 ? '#f5caff' : '#a44df5', 2.2);
      if (i === 1) {
        for (let j = 0; j < 8; j++) {
          c.rotate(PI / 4);
          star(0, r, 14, gold);
        }
      }
      end();
    }
    for (let j = 0; j < 3; j++) {
      let u = mod(t * 0.7 + j * 0.333, 1);
      save();
      alpha(1 - u);
      dot(0, 0, 80 * u, '#951ffe41', '#e8affa', 4);
      end();
    }
    end();
    for (let h = 0; h < 2; h++) {
      let off = h * 19 - 10;
      stroke([x + off - 6, y - 13, x + off + 6, y, x + off - 6, y + 13], white, 5);
    }
    if (du > 0) burst(x, y, du / 0.6, 170, 3, 21, '#f388ff');
  }
  function bramble(x, y, n = 3) {
    move(x, y, 1, 0.045 * sin(t * 3 + x));
    for (let j = 0; j < n; j++) {
      move(0, j * 75, 1, 0.1 * sin(t * 2 + j));
      let a = [];
      for (let k = 0; k < 20; k++) {
        let r = k % 2 ? 29 : 49;
        a.push(r * cos((k * PI) / 10), r * sin((k * PI) / 10));
      }
      line(a, '#2e184e', '#fa507f', 3);
      dot(0, 0, 25, '#1e1737', '#6f2a62', 3);
      for (const k of [-1, 1]) {
        move(k * 11, 0, 1, -k * 0.43);
        oval(0, 0, 8, 3.7, '#ff4264');
        end();
      }
      end();
    }
    end();
  }
  function petalToken(x, y, n) {
    let p = sin(4 * t + n);
    glow(x, y, 61, '#ffb544', 0.59);
    move(x, y, 1 + 0.055 * p, p * 0.11);
    dot(0, 0, 28, '#bd4a23', '#fff9c3', 3);
    dot(0, 0, 24, '#ffb21d', '#fd7e17', 2.5);
    flower(0, 0, 17, '#fff8c2', '#fff4d3');
    star(19, -18, 12 + 6 * p);
    end();
  }
  const E = KomaEngine;
  const app = document.getElementById('app');
  const safe = { x: 0, y: 0, width: 1, height: 1, fit: 1 };
  let w = 1,
    h = 1,
    history = [],
    fx = [],
    arrival = {},
    startWin = -1,
    camera = null,
    small = false,
    scale = 1;
  function resize() {
    w = canvas.clientWidth || 1;
    h = canvas.clientHeight || 1;
    // Preserve native detail through 4K, with a bounded backing store.
    res = min(
      devicePixelRatio || 1,
      3,
      max(1, sqrt(3600000 / (w * h))),
      sqrt(8294400 / (w * h)),
      8192 / max(w, h),
    );
    canvas.width = max(1, round(w * res));
    canvas.height = max(1, round(h * res));
    const style = getComputedStyle(app);
    const inset = (side) => parseFloat(style.getPropertyValue('--safe-' + side)) || 0;
    safe.x = inset('left');
    safe.y = inset('top');
    safe.width = max(1, w - safe.x - inset('right'));
    safe.height = max(1, h - safe.y - inset('bottom'));
    safe.fit = min(1, safe.width / 320, safe.height / 260);
    app.style.setProperty('--fit', safe.fit);
    const region = boardRegion(false);
    small = region.view < 1600;
    app.classList.toggle('can-pan', small);
    camera = null;
  }
  function boardRegion(overview) {
    const { width, height, fit } = safe;
    const ratio = width / height;
    // Keep the active flight area between controls on short embeds.
    const band = min(66 * fit, height * 0.25);
    const desired = overview || ratio >= 0.94 ? 1600 : max(960, ratio * 1530);
    const unit = min(width / desired, height / 900, (height - 2 * band) / 680);
    return { unit, view: min(1600, max(desired, width / unit)) };
  }
  function reset() {
    t = 0;
    history = [];
    fx = [];
    arrival = {};
    startWin = -1;
    camera = null;
  }
  function emit(e) {
    if (e.type === 'jump' || e.type === 'portal' || e.type === 'respawn') history = [];
    if (e.type === 'land' || e.type === 'respawn') arrival[e.index] = t;
    if (e.type === 'win') startWin = t;
    if (e.type === 'portal') fx.push({ x: e.inX, y: e.inY, start: t, type: e.type });
    fx.push({ ...e, start: t });
  }
  function aimGuide(shot, ghost) {
    const good = shot.type === 'land' || shot.type === 'win';
    let points = shot.points;
    save();
    if (ghost) alpha(0.69);
    for (let i = 1; i < points.length - 1; i++) {
      const p = points[i];
      if (!p) continue;
      dot(...p, 6 + 1.8 * sin(8 * t - i * 0.68), i % 3 === 0 ? '#ffe17a' : white, '#152344bc', 2);
    }
    if (points.length > 1) {
      const last = points[points.length - 1];
      const x = max(25, min(1575, last[0])),
        y = max(34, min(861, last[1]));
      dot(x, y, 26, '#132749b8', navy, 7);
      dot(x, y, 26, null, good ? '#8affd6' : white, 4);
      if (good) stroke([x - 12, y - 1, x - 3, y + 9, x + 12, y - 9], '#98ffda', 6);
      else stroke([x - 8, y - 8, x + 8, y + 8, x, y, x - 8, y + 8, x + 8, y - 8], '#ff9992', 5);
    }
    end();
  }
  function renderObjects(s, pull, shot, reduce, overview, delta) {
    const l = s.level,
      last = l.points.length - 1;
    const { view, unit } = boardRegion(overview);
    scale = unit;
    const focus = min(1600 - view, max(0, s.x - view * 0.248));
    if (camera === null || reduce || view === 1600) camera = focus;
    else if (s.mode !== 'miss') camera += (focus - camera) * (1 - Math.exp(-delta * 11));
    const offX = safe.x + (safe.width - scale * view) / 2 - scale * camera,
      offY = safe.y + (safe.height - 900 * scale) / 2;
    move(offX, offY, scale);
    for (const p of l.gusts) gust(...p);
    for (const p of l.hazards) bramble(...p);
    l.portals.forEach(([x, y], k) => gate(x, y, k ? -1 : 1, -1));
    for (let k = 0; k < last; k++) {
      let p = E.place(l, k, s.time),
        m = l.points[k][2];
      if (m) {
        let y0 = l.points[k][1] + 49;
        save();
        c.setLineDash([7, 9]);
        stroke([p[0], y0 - abs(m), p[0], y0 + abs(m)], '#fffeecba', 5);
        end();
        for (let v of [-1, 1]) dot(p[0], y0 + abs(m) * v, 6, white, navy, 2);
      }
      lantern(
        ...p,
        k,
        k === s.checkpoint && s.mode === 'rest',
        reduce || arrival[k] === undefined ? -1 : t - arrival[k],
        m,
        l.world,
      );
    }
    goal(...l.points[last], startWin < 0 ? -1 : t - startWin);
    for (let k = 0; k < 3; k++) if (!(s.mask & (1 << k))) petalToken(...l.tokens[k], k);

    // Silent, optional demonstration on the first lantern.
    if (
      !reduce &&
      l.num === 1 &&
      s.mode === 'rest' &&
      s.checkpoint === 0 &&
      !pull &&
      s.attempts < 2
    ) {
      const u = mod(t, 4.8) - 1;
      if (u > 0 && u < 3) {
        save();
        alpha(fade(u, 3, 0.38));
        const k = ease(u / 1.2);
        const px = s.x - 75 * k,
          py = s.y + 144 * k;
        if (k > 0.2) aimGuide(E.preview(s, -75 * k, 144 * k), true);
        stroke([s.x, s.y, px, py], navy, 10);
        stroke([s.x, s.y, px, py], gold, 5);
        dot(px, py, 27, '#ffffff69', white, 4);
        dot(px, py, 12, white);
        end();
      }
    }
    if (shot) {
      aimGuide(shot, false);
      const px = s.x + pull[0],
        py = s.y + pull[1];
      stroke([s.x, s.y, px, py], '#4a1e47b8', 12);
      stroke([s.x, s.y, px, py], '#ffd670', 6);
      dot(px, py, 23, '#fff6', white, 3);
      dot(px, py, 10, white);
    }
    const air = s.mode === 'flight';
    if (air && !reduce) {
      history.push([s.x, s.y, t]);
      if (history.length > 40) history.shift();
    }
    history = history.filter((v) => t - v[2] < 0.24);
    if (!reduce)
      for (let j = 1; j < history.length; j++) {
        let [x, y, a] = history[j],
          sz = cl(1 - (t - a) / 0.24);
        let pts = [history[j - 1][0], history[j - 1][1], x, y];
        stroke(pts, '#ff904095', 26 * sz);
        stroke(pts, '#fffacc', 10 * sz);
        if (j % 2)
          star(x + 6 * cos(t * 28 + j), y + 16 * sin(t * 18 + j), 3 + sz * 9, white, t + j);
      }
    if (s.mode !== 'miss') {
      const face = s.mode === 'won' || (air && s.vx < 0) || (!air && pull?.[0] > 0) ? -1 : 1;
      const rot = air ? 0.52 * Math.atan2(s.vy, abs(s.vx) + 0.01) * face : pull ? -0.085 * face : 0;
      fox(s.x, s.y, 1.5, rot, air ? 1 : 0, pull ? 1 : 0, face);
    }
    fx = fx.filter((e) => t - e.start < 0.85);
    if (!reduce)
      for (let e of fx) {
        const u = t - e.start;
        const miss = e.type === 'miss',
          big = e.type === 'token' || e.type === 'portal';
        if (e.type !== 'win')
          burst(
            e.x,
            e.y,
            u / (big ? 0.7 : 0.42),
            big ? 129 : 79,
            e.index || 1,
            big ? 23 : 12,
            miss ? '#ff7594' : e.type === 'portal' ? '#c09aff' : gold,
          );
      }
    end();
    if (view + camera < l.points[last][0] - 140) {
      move(
        safe.x + safe.width - 22 * safe.fit,
        max(safe.y + 88 * safe.fit, offY + 60 * scale),
        safe.fit,
      );
      dot(0, 0, 16, '#182443cc', gold, 1.4);
      stroke([-2, -6, 4, 0, -2, 6], white, 3);
      end();
    }
  }
  function draw(clock, delta, opts) {
    t = clock;
    c.setTransform(res, 0, 0, res, 0, 0);
    c.clearRect(0, 0, w, h);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const { state, reduce, world, overview, pull, shot } = opts;
    if (!reduce) {
      const mode = world === 1 ? 'jade' : world > 1 ? 'gold' : 'pink';
      particles(t * 0.68, state ? 35 : 48, mode, 0.87);
      particles(t * 0.61, 26, 'gold', 1.03, 0.33);
    }
    if (state) renderObjects(state, pull, shot, reduce, overview, delta);
  }
  resize();
  return {
    draw,
    reset,
    emit,
    resize,
    get small() {
      return small;
    },
  };
})();
