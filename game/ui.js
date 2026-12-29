'use strict';
window.KomaUI = (() => {
  const shapes = {
    play: '<path fill="currentColor" stroke="currentColor" stroke-linejoin="round" d="M6 3l15 9L6 21z"/>',
    next: '<path d="M9 5l7 7-7 7"/>',
    prev: '<path d="M15 5l-7 7 7 7"/>',
    pause:
      '<rect x="5" y="3" width="5" height="18" rx="1.5" fill="currentColor" stroke="none"/><rect x="14" y="3" width="5" height="18" rx="1.5" fill="currentColor" stroke="none"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    book: '<path d="M12 6Q7 3 2 5v15q5-2 10 0 5-2 10 0V5q-5-2-10 1v14"/>',
    gear: '<circle cx="12" cy="12" r="3.25"/><path d="M10 2h4l.9 2.8 1.9.9 2.7-.8 2 3.4-2 2.1v3.2l2 2.1-2 3.4-2.7-.8-1.9.9L14 22h-4l-.9-2.8-1.9-.9-2.7.8-2-3.4 2-2.1v-3.2l-2-2.1 2-3.4 2.7.8 1.9-.9z"/>',
    help: '<path d="M6.5 8a5.5 5.5 0 1 1 8 4.8c-1.5.75-2.5 1.2-2.5 3"/><circle fill="currentColor" cx="12" cy="20.3" r=".75"/>',
    map: '<path d="M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2zM9 3v15m6-12v15"/>',
    retry: '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
    home: '<path d="M2 11L12 3l10 8m-17-2v12h5v-7h4v7h5V9"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/>',
    letter: '<rect x="2" y="5" width="20" height="15" rx="2"/><path d="M3 7l9 7 9-7"/>',
    hint: '<path d="M9 17c0-3-4-4-4-9a7 7 0 0 1 14 0c0 5-4 6-4 9zM10 21h4"/>',
    view: '<path d="M3 9V4h5m8 0h5v5m0 6v5h-5M8 20H3v-5"/>',
    focus: '<circle cx="10" cy="10" r="7"/><path d="M16 16l5 5M7 10h6m-3-3v6"/>',
    medal:
      '<path d="M6 13L4 22l5-2 3 2 3-2 5 2-2-9"/><circle cx="12" cy="9" r="7"/><path d="M9 9l2 2 4-4"/>',
    star: '<path fill="currentColor" stroke="none" d="M12 0Q13 10 22 12 13 14 12 24 11 14 2 12 11 10 12 0"/>',
    flower:
      Array.from(
        { length: 5 },
        (_, i) =>
          '<path transform="rotate(' +
          i * 72 +
          ' 12 12)" d="M12 13Q4 5 10 1l2 1.8L14 1q6 4-2 12Z" fill="currentColor" stroke-width=".45" stroke="var(--petal-edge,#ffefbe)"/>',
      ).join('') + '<circle cx="12" cy="12" r="2.1" fill="var(--heart,#ffe487)" stroke="none"/>',
  };
  const icon = (name) =>
    name
      ? '<svg viewBox="0 0 24 24" class="ico ' +
        name +
        '" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' +
        shapes[name] +
        '</svg>'
      : '';
  const button = (id, label, shape = '', style = 'dark', extra = '') =>
    '<button type="button" data-act="' +
    id +
    '" class="' +
    style +
    '" ' +
    extra +
    '>' +
    icon(shape) +
    '<span>' +
    label +
    '</span></button>';
  const circle = (id, label, shape, extra = '') =>
    button(id, label, shape, 'orb', 'aria-label="' + label + '" title="' + label + '" ' + extra);
  const pad = (n) => String(n).padStart(2, '0');
  const flowers = (value, mask = false) =>
    [0, 1, 2]
      .map(
        (i) =>
          '<i class="blossom ' +
          ((mask ? value & (1 << i) : i < value) ? 'lit' : '') +
          '">' +
          icon('flower') +
          '</i>',
      )
      .join('');
  const worlds = [
    'Sakura Academy',
    'Bamboo Forest',
    'Sky Islands',
    'Moonlight Village',
    'Celestial Castle',
  ];
  const worldArt = ['worlds0', 'worlds1', 'worlds2', 'worlds3', 'ending0'];
  const wishing = [
    ['Aki', 'I want to sing on stage.'],
    ['Ren', 'I hope my little brother learns to ride my bike.'],
    ['Hana', 'I wish we could keep the stray cat behind the gym.'],
    ['Ken', 'I want to hit one ball over the fence. Just one.'],
    ['Sora', 'I hope the new kid sits next to me.'],
    ['Yui', 'I want to find the fireflies we saw last summer.'],
    ['Riku', 'I hope Grandpa can come fishing again.'],
    ['Nana', 'I want to draw a forest that feels alive.'],
    ['Jun', 'I wish Dad could take a whole day off.'],
    ['Emi', 'I want to be brave enough to say sorry.'],
    ['Rei', 'I want to build a kite that flies above the clouds.'],
    ['Kai', 'I hope my paper plane reaches the sea.'],
    ['Hina', 'I want to see snow from an airplane.'],
    ['Tomo', 'I wish my sister could hear the song I wrote her.'],
    ['Mei', 'I want to show Mum where the stars go at dawn.'],
    ['Yuta', 'I hope our lantern floats the farthest.'],
    ['Aya', 'I wish the bakery would bring back peach buns.'],
    ['Haru', 'I want to ask someone to dance at the festival.'],
    ['Fumi', 'I wish my shadow would stop copying me.'],
    ['Nao', 'I hope we can still meet here next summer.'],
    ['Akira', 'I want to remember how our classroom sounds.'],
    ['Tsubasa', 'I hope our class photo makes Mio laugh.'],
    ['Rin', 'I wish I had told Mio she was my first friend.'],
    ['Itsuki', 'I hope Mio finds a window seat on the train.'],
    ['Mio', 'I wish today would never end.'],
  ];
  const stories = {
    1: [
      [
        'story0',
        'Mio',
        'Today was my last day at Sakura Academy. Tomorrow, I’d be living across the sea.',
      ],
      ['story1', 'Mio', 'The bell fell silent. All 25 of our farewell wishes flew out of the window!'],
      ['story2', 'Mio', 'Then Koma, the fox I folded from paper, sprang to life.'],
      ['story3', 'Mio', 'Wait for me, Koma! Let’s bring those wishes home.'],
    ],
    6: [['journey0', 'Mio', 'Five wishes found. The forest spirits showed us a shortcut on the wind.']],
    11: [['journey1', 'Mio', 'Ten letters safe in my bag. The next five were soaring over the clouds.']],
    16: [
      ['journey2', 'Mio', 'By nightfall, fifteen wishes were safe. Koma’s reflection ran ahead of us.'],
    ],
    21: [['ending0', 'Mio', 'Twenty wishes. Five more to find before I could catch my train.']],
    25: [['ending1', 'The guardian', 'The last letter is yours, Mio. I only did what you asked.']],
    26: [
      ['ending2', 'Mio', 'I knew that handwriting. My wish was the reason the bell never rang.'],
      ['journey3', 'Mio', 'It’s okay, Koma. I’m ready now. Ring the bell.'],
      ['ending3', 'Mio', 'I promised to write to everyone. This time, I’d put stamps on the letters.'],
    ],
  };
  return { icon, button, circle, pad, flowers, worlds, worldArt, wishing, stories };
})();
