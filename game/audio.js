'use strict';
// One context keeps the soundtrack and all simultaneous effects under the host mute.
window.KomaAudio = (() => {
  const cues = {
    paper: [0.15, 1.13, 2],
    jump: [2, 0.52, 0.54],
    token: [3.985, 0.78, 2.75],
    land: [8.51, 0.19, 0.35],
    portal: [8.72, 1.18, 0.55],
    win: [10.03, 2.15, 0.72],
    bell: [13.96, 1.94, 0.85],
    miss: [8.51, 0.19, 0.37, 0.65],
    tap: [3.985, 0.49, 1.65, 1.35],
  };
  let ctx,
    output,
    music,
    effects,
    current,
    selected = 'spring',
    settings;
  const bank = {},
    loading = {},
    activeEffects = new Map();
  function releaseEffect(node) {
    const vol = activeEffects.get(node);
    if (!vol) return;
    activeEffects.delete(node);
    node.onended = null;
    node.disconnect();
    vol.disconnect();
  }
  function load(name) {
    if (loading[name] || bank[name] || !ctx || KomaPlatform.paused) return;
    loading[name] = true;
    const src = window.BundledAudio?.[name] || 'assets/' + name + '.mp3';
    fetch(src)
      .then((r) => r.arrayBuffer())
      .then((bytes) => new Promise((ok, fail) => ctx.decodeAudioData(bytes, ok, fail)))
      .then((b) => {
        bank[name] = b;
        sync();
      })
      .catch(() => {
        loading[name] = false;
      });
  }
  function unlock(data) {
    settings = data;
    if (!ctx) {
      if (KomaPlatform.paused || !(data.music || data.sfx)) return;
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      try {
        ctx = new C();
      } catch {
        return;
      }
      output = ctx.createGain();
      output.connect(ctx.destination);
      music = ctx.createGain();
      music.connect(output);
      music.gain.value = 0.34;
      effects = ctx.createGain();
      effects.connect(output);
    }
    sync();
  }
  function sync() {
    if (!ctx) {
      if (settings && KomaPlatform.audioEnabled) unlock(settings);
      return;
    }
    const active = KomaPlatform.audioEnabled && !KomaPlatform.paused && (settings.music || settings.sfx);
    output.gain.value = active ? 1 : 0;
    effects.gain.value = settings.sfx ? 1 : 0;
    // Muting leaves play running, so old effects must not resume in a later
    // scene. A host pause freezes the game and its audio together.
    if (!settings.sfx || (!KomaPlatform.paused && !KomaPlatform.audioEnabled)) {
      for (const node of activeEffects.keys()) {
        node.stop();
        releaseEffect(node);
      }
    }
    if (current && (current.name !== selected || !settings.music)) {
      current.node.onended = null;
      current.node.stop();
      current.node.disconnect();
      current = null;
    }
    if (!active) {
      if (ctx.state !== 'closed') ctx.suspend().catch(() => {});
      return;
    }
    if (ctx.state !== 'closed') ctx.resume().catch(() => {});
    if (settings.sfx) load('tones');
    if (!selected || !settings.music || current) return;
    if (!bank[selected]) {
      load(selected);
      return;
    }
    const node = ctx.createBufferSource();
    node.connect(music);
    node.buffer = bank[selected];
    node.loop = selected === 'spring';
    current = { node, name: selected };
    node.onended = () => {
      if (current?.node !== node) return;
      node.disconnect();
      current = null;
      // Wait for a fresh track request. An ordinary input also calls sync().
      selected = null;
    };
    node.start();
  }
  function play(name, pitch = 1) {
    if (!ctx || !settings.sfx || !bank.tones || !KomaPlatform.audioEnabled || KomaPlatform.paused)
      return;
    const [start, length, level, speed = 1] = cues[name];
    const node = ctx.createBufferSource(),
      vol = ctx.createGain(),
      now = ctx.currentTime;
    node.buffer = bank.tones;
    node.connect(vol);
    vol.connect(effects);
    node.playbackRate.value = pitch * speed;
    vol.gain.value = level;
    vol.gain.setValueAtTime(level, now + (length / (pitch * speed)) * 0.85);
    vol.gain.linearRampToValueAtTime(0, now + length / (pitch * speed));
    activeEffects.set(node, vol);
    node.onended = () => releaseEffect(node);
    node.start(0, start, length);
  }
  return {
    unlock,
    sync,
    play,
    track(name) {
      selected = name;
      sync();
    },
  };
})();
