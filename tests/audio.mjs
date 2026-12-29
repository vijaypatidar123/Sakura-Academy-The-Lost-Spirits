// Run with node tests/audio.mjs. No browser or network required.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../game/audio.js', import.meta.url), 'utf8');
const settle = () => new Promise((resolve) => setImmediate(resolve));

function harness(decode = (name, ok) => ok(name)) {
  const starts = [];
  const host = { paused: false, audioEnabled: true };
  const settings = { music: true, sfx: true };
  class Node {
    connect(dest) {
      this.dest = dest;
    }
    disconnect() {
      this.dest = null;
    }
  }
  class BufferSource extends Node {
    playbackRate = {};
    stopped = false;
    start() {
      starts.push(this);
    }
    stop() {
      this.stopped = true;
    }
  }
  class AudioContext {
    destination = {};
    currentTime = 0;
    createGain() {
      return Object.assign(new Node(), {
        gain: { setValueAtTime() {}, linearRampToValueAtTime() {} },
      });
    }
    createBufferSource() {
      return new BufferSource();
    }
    decodeAudioData(name, ok, fail) {
      decode(name, ok, fail);
    }
    async suspend() {
      this.state = 'suspended';
    }
    async resume() {
      this.state = 'running';
    }
  }
  const window = { AudioContext };
  runInNewContext(source, {
    window,
    KomaPlatform: host,
    fetch: async (url) => ({ arrayBuffer: async () => url.match(/assets\/(\w+)\.mp3/)[1] }),
  });
  const audio = window.KomaAudio;
  audio.unlock(settings);
  return { audio, host, settings, played: (name) => starts.filter((node) => node.buffer === name) };
}

test('host mute discards simultaneous effects while a true pause preserves them', async () => {
  const { audio, host, played } = harness();
  await settle();
  audio.play('win');
  audio.play('bell');
  const effects = played('tones');
  assert.equal(effects.length, 2);
  host.audioEnabled = false;
  host.paused = true;
  audio.sync();
  assert(effects.every((node) => !node.stopped));
  host.paused = false;
  host.audioEnabled = true;
  audio.sync();
  assert(effects.every((node) => !node.stopped));
  host.audioEnabled = false;
  audio.sync();
  audio.play('token');
  host.audioEnabled = true;
  audio.sync();
  assert(effects.every((node) => node.stopped && !node.dest));
  assert.equal(played('tones').length, 2);
  assert.equal(played('spring').length, 1);
  assert(!played('spring')[0].stopped);
});

test('turning effects off cancels pending sounds even with music disabled', async () => {
  const { audio, settings, played } = harness();
  await settle();
  settings.music = false;
  audio.sync();
  audio.play('land');
  const [old] = played('tones');
  old.onended();
  assert(!old.dest);
  audio.play('tap');
  settings.sfx = false;
  audio.sync();
  settings.sfx = true;
  audio.sync();
  audio.play('jump');
  assert(!old.stopped);
  assert(played('tones')[1].stopped);
  assert(!played('tones')[2].stopped);
});

test('the finale plays once per request and can be replayed after it ends', async () => {
  const { audio, settings, played } = harness();
  await settle();
  audio.track('finale');
  await settle();
  const [first] = played('finale');
  assert(!first.loop);
  first.onended?.();
  audio.unlock(settings);
  assert.equal(played('finale').length, 1);
  audio.track('finale');
  assert.equal(played('finale').length, 2);
  assert(!first.dest);
  audio.track('spring');
  assert(played('finale')[1].stopped);
  assert(played('spring')[1].loop);
});

test('a late failed decode leaves the current music alone and permits retry', async () => {
  let reject;
  const { audio, played } = harness((name, ok, fail) => {
    if (name === 'finale' && !reject) reject = fail;
    else ok(name);
  });
  await settle();
  audio.track('finale');
  await settle();
  audio.track('spring');
  reject(new Error('Decode interrupted'));
  await settle();
  assert.equal(played('finale').length, 0);
  assert(!played('spring').at(-1).stopped);
  audio.track('finale');
  await settle();
  assert.equal(played('finale').length, 1);
});

test('a late successful decode cannot replace the menu track or play while muted', async () => {
  let finish;
  const { audio, host, played } = harness((name, ok) => {
    if (name === 'finale') finish = () => ok(name);
    else ok(name);
  });
  await settle();
  audio.track('finale');
  await settle();
  host.audioEnabled = false;
  audio.sync();
  audio.track('spring');
  finish();
  await settle();
  assert.equal(played('finale').length, 0);
  assert.equal(played('spring').length, 1);
  host.audioEnabled = true;
  audio.sync();
  assert.equal(played('spring').length, 2);
  assert.equal(played('finale').length, 0);
});
