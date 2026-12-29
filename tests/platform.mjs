// Run with node tests/platform.mjs. No network requests or browser required.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

const source = readFileSync(new URL('../game/platform.js', import.meta.url), 'utf8');
const release = source.replace(/\/\* STANDALONE_START \*\/[\s\S]*?\/\* STANDALONE_END \*\//g, '');
const turn = () => new Promise((resolve) => setImmediate(resolve));
function defer() {
  let resolve, reject;
  const promise = new Promise((a, b) => {
    resolve = a;
    reject = b;
  });
  return { promise, resolve, reject };
}
function loadClock() {
  let now = 0;
  const alarms = new Map();
  return {
    performance: { now: () => now },
    timeout(fn, delay) {
      const id = Symbol();
      alarms.set(id, { at: now + delay, fn });
      return id;
    },
    cancel: (id) => alarms.delete(id),
    advance(ms) {
      now += ms;
      for (const [id, { at, fn }] of alarms) {
        if (at <= now) {
          alarms.delete(id);
          fn();
        }
      }
    },
    pending: () => alarms.size
  };
}
function harness(options = {}) {
  const writes = [],
    scores = [],
    log = [],
    issues = [],
    events = {};
  const sdk = {
    IN_PLAYABLES_ENV: true,
    game: {
      firstFrameReady() {
        log.push('loading');
      },
      gameReady() {
        log.push('ready');
      },
      loadData() {
        log.push('load');
        return options.read?.() ?? '';
      },
      saveData(data) {
        log.push('save');
        assert.ok(typeof data === 'string' && Buffer.byteLength(data) < 65536);
        writes.push(JSON.parse(data));
        return options.write?.(data, writes.length);
      }
    },
    engagement: {
      sendScore({ value }) {
        log.push('score');
        assert.ok(Number.isSafeInteger(value) && value > 0 && value <= 75);
        scores.push(value);
        return options.post?.(value);
      }
    },
    health: {
      logWarning() {
        log.push('warning');
      },
      logError() {
        log.push('error');
      }
    },
    system: {
      onPause(fn) {
        events.pause = fn;
      },
      onResume(fn) {
        events.resume = fn;
      },
      isAudioEnabled() {
        return options.audio ?? false;
      },
      onAudioEnabledChange(fn) {
        events.audio = fn;
      }
    }
  };
  const window = { ytgame: options.noSdk ? undefined : sdk };
  let reads = 0;
  Object.defineProperty(window, 'localStorage', {
    get() {
      reads++;
      if (options.storage) return options.storage;
      throw Error('No browser storage');
    }
  });
  const document = {
    hidden: false,
    addEventListener(name, fn) {
      assert.equal(name, 'visibilitychange');
      (events.visibility ??= []).push(fn);
    }
  };
  const hooks = {
    onAudio(value) {
      log.push(value ? 'audible' : 'muted');
    },
    onPause() {
      log.push('pause');
    },
    onResume() {
      log.push('resume');
    },
    onIssue(message) {
      issues.push(message);
    }
  };
  runInNewContext(options.standalone ? source : release, {
    window,
    document,
    performance: options.performance ?? performance,
    clearTimeout: options.cancel ?? clearTimeout,
    setTimeout: options.timeout ?? setTimeout
  });
  return {
    api: window.KomaPlatform,
    hooks,
    writes,
    scores,
    log,
    events,
    issues,
    document,
    reads: () => reads
  };
}

test('release excludes every standalone-only fallback', async () => {
  assert.doesNotMatch(release, /localStorage|visibilitychange|document\.hidden/);
  const { api, hooks, issues, reads } = harness({ noSdk: true });
  const data = await api.boot(hooks);
  api.ready();
  await api.save(data);
  assert.equal(api.hosted, true);
  assert.equal(api.audioEnabled, false);
  assert.equal(issues.length, 1);
  assert.equal(reads(), 0);
});

test('boot/ready occur once, cloud load precedes writes, scores follow writes', async () => {
  const gate = defer();
  const { api, hooks, log, scores, writes, reads } = harness({ read: () => gate.promise });
  api.ready();
  const boot = api.boot(hooks);
  assert.equal(boot, api.boot());
  api.save({ best: [3] });
  assert.deepEqual(log, ['loading', 'muted', 'load']);
  gate.resolve('');
  const profile = await boot;
  assert.equal(profile.best.length, 25);
  assert.ok(profile.best.every((n) => n === -1));
  assert.ok(profile.clean.every((n) => n === false));
  assert.ok(profile.music && profile.sfx && !profile.reduced && !profile.ending && !profile.intro);
  api.ready();
  api.ready();
  await api.save(profile); // No progress yet.
  assert.equal(writes.length, 0);
  profile.best[0] = 0;
  await api.save(profile);
  assert.deepEqual(scores, []);
  profile.best[0] = 2;
  await api.save(profile);
  assert.deepEqual(scores, [2]);
  assert.deepEqual(log, ['loading', 'muted', 'load', 'ready', 'save', 'save', 'score']);
  profile.best.fill(3);
  await api.save(profile);
  assert.deepEqual(scores, [2, 75]);
  assert.equal(reads(), 0);
});

test('legacy save, corrupt fields, run limits and restored best total', async () => {
  const { api, hooks, writes, scores } = harness({
    read: () =>
      JSON.stringify({
        best: [2, 0, false, 1.2, 15, null, '1'],
        clean: [true, false, true],
        music: false,
        sfx: 'true',
        run: { num: 3, checkpoint: 2, mask: 5, misses: 12000, attempts: 85, extra: true },
        reduced: true,
        username: 'UNUSED'
      })
  });
  const data = await api.boot(hooks);
  assert.equal(data.v, 1);
  assert.equal(data.best[0], 2);
  assert.equal(data.best[1], 0);
  assert.ok(data.best.slice(2).every((n) => n === -1));
  assert.ok(data.clean[0] && !data.clean[2]);
  assert.ok(data.reduced && !data.music && data.sfx);
  assert.equal(data.run.num, 3);
  assert.equal(data.run.mask, 5);
  assert.equal(data.run.misses, 9999);
  assert.equal(data.run.attempts, 85);
  assert.equal(data.username, undefined);
  assert.equal(data.run.extra, undefined);
  api.ready();
  assert.deepEqual(scores, [2]);
  data.run.num = 18;
  data.music = true;
  await api.save(data);
  assert.equal(writes[0].run, null);
  assert.deepEqual(scores, [2]);
});

test('unreadable, future or failed save reads cannot overwrite cloud data', async () => {
  for (const read of [
    () => 'invalid',
    () => 'false',
    () => 'null',
    () => '[]',
    () => '{"v":2}',
    () => Promise.reject(undefined),
    () => {
      throw Error('offline');
    }
  ]) {
    const { api, hooks, writes, scores, issues, reads } = harness({ read });
    const data = await api.boot(hooks);
    api.ready();
    data.best[0] = 3;
    await api.save(data);
    assert.equal(issues.length, 1);
    assert.equal(writes.length, 0);
    assert.equal(scores.length, 0);
    assert.equal(reads(), 0);
  }
});

test('stalled load keeps session playable, late data cannot be overwritten', async () => {
  const gate = defer();
  const { api, hooks, issues, writes } = harness({
    read: () => gate.promise,
    timeout: (fn) => setTimeout(fn, 1)
  });
  const data = await api.boot(hooks);
  assert.equal(issues.length, 1);
  gate.resolve('{"best":[3]}');
  await turn();
  data.intro = true;
  api.ready();
  await api.save(data);
  assert.equal(writes.length, 0);
});

test('checkpoint updates coalesce during write and replay cannot lower best', async () => {
  const gate = defer();
  const { api, hooks, writes, scores } = harness({
    write: (_, n) => (n === 1 ? gate.promise : undefined)
  });
  const data = await api.boot(hooks);
  api.ready();
  data.best[0] = 3;
  data.clean[0] = true;
  const writing = api.save(data);
  data.best[0] = 1;
  data.clean[0] = false;
  data.music = false;
  api.save(data);
  data.best[1] = 2;
  data.run = { num: 3, checkpoint: 2, mask: 3, attempts: 3, misses: 1 };
  api.save(data);
  data.run.mask = 0; // Mutation after snapshot.
  assert.equal(writes.length, 1);
  assert.deepEqual(scores, []);
  gate.resolve();
  await writing;
  assert.equal(writes.length, 2);
  assert.equal(writes[1].run.mask, 3);
  assert.equal(writes[1].best[0], 3);
  assert.equal(writes[1].clean[0], true);
  assert.equal(writes[1].music, false);
  assert.deepEqual(scores, [3, 5]);
});

test('pause during boot suspends continuation, resume respects latest host mute', async () => {
  const gate = defer();
  const { api, hooks, events, log } = harness({ read: () => gate.promise, audio: true });
  let loaded = false;
  const boot = api.boot(hooks).then(() => (loaded = true));
  assert.ok(api.audioEnabled);
  events.pause();
  events.pause();
  assert.ok(!api.audioEnabled && api.paused);
  events.audio(false);
  gate.resolve('');
  await turn();
  assert.equal(loaded, false);
  assert.deepEqual(log, ['loading', 'audible', 'load', 'pause']);
  events.resume();
  events.resume();
  await boot;
  assert.ok(!api.audioEnabled && !api.paused);
  assert.deepEqual(log.slice(-2), ['muted', 'resume']);
  events.audio(true);
  assert.equal(api.audioEnabled, true);
});

test('long host pauses preserve cloud data and allow subsequent writes', async () => {
  for (const duringPause of [true, false]) {
    const clock = loadClock();
    const gate = defer();
    const { api, hooks, events, issues, scores, writes } = harness({
      ...clock,
      read: () => gate.promise
    });
    const boot = api.boot(hooks);
    clock.advance(1100);
    events.pause();
    clock.advance(30000);
    await turn();
    const payload = '{"v":1,"best":[3,3,3]}';
    if (duringPause) gate.resolve(payload);
    await turn();
    assert.deepEqual(issues, []);
    assert.deepEqual(writes, []);
    events.resume();
    if (!duringPause) {
      clock.advance(2399);
      gate.resolve(payload);
    }
    const data = await boot;
    api.ready();
    assert.deepEqual(issues, []);
    assert.equal(clock.pending(), 0);
    assert.deepEqual(scores, [9]);
    data.music = false;
    await api.save(data);
    assert.deepEqual(writes[0].best.slice(0, 3), [3, 3, 3]);
    assert.equal(writes[0].music, false);
  }
});

test('only active loading time counts toward the cutoff across multiple pauses', async () => {
  const clock = loadClock();
  const gate = defer();
  const { api, hooks, events, issues, writes } = harness({ ...clock, read: () => gate.promise });
  const boot = api.boot(hooks);
  for (const ms of [1000, 1500]) {
    clock.advance(ms);
    events.pause();
    assert.equal(clock.pending(), 0);
    clock.advance(10000);
    events.resume();
    assert.equal(clock.pending(), 1);
  }
  clock.advance(999);
  await turn();
  assert.deepEqual(issues, []);
  clock.advance(1);
  const data = await boot;
  assert.equal(issues.length, 1);
  assert.equal(clock.pending(), 0);
  gate.resolve('{"best":[3]}');
  await turn();
  data.music = false;
  await api.save(data);
  assert.deepEqual(writes, []);
});

test('last checkpoint starts at pause, further calls and scores wait for resume', async () => {
  const { api, hooks, events, log, scores, writes } = harness();
  const data = await api.boot(hooks);
  api.ready();
  data.best[0] = 1;
  events.pause();
  assert.deepEqual(log.slice(-2), ['save', 'pause']);
  data.best[1] = 2;
  await api.save(data);
  await turn();
  assert.equal(writes.length, 1);
  assert.equal(scores.length, 0);
  events.resume();
  await turn();
  assert.equal(writes.length, 2);
  assert.equal(scores.at(-1), 3);
});

test('failed write never posts score, next successful write recovers', async () => {
  const { api, hooks, writes, scores, issues, log } = harness({
    write: (_, n) => (n <= 2 ? Promise.reject(undefined) : undefined),
    post: () => Promise.reject(undefined)
  });
  const data = await api.boot(hooks);
  api.ready();
  data.best[0] = 2;
  await api.save(data);
  assert.equal(writes.length, 2);
  assert.equal(issues.length, 1);
  assert.deepEqual(scores, []);
  await api.save(data);
  assert.deepEqual(scores, [2]);
  await turn();
  assert.equal(log.at(-1), 'warning');
  api.report();
  assert.equal(log.at(-1), 'error');
});

test('standalone fallback stores progress and reacts to tab visibility only without SDK', async () => {
  const map = new Map();
  const storage = { getItem: (k) => map.get(k), setItem: (k, v) => map.set(k, v) };
  const options = { storage, standalone: true, noSdk: true };
  const { api, hooks, events, document } = harness(options);
  const data = await api.boot(hooks);
  assert.ok(!api.hosted && api.audioEnabled);
  data.best[0] = 1;
  data.intro = true;
  document.hidden = true;
  events.visibility.forEach((fn) => fn());
  assert.ok(api.paused);
  document.hidden = false;
  events.visibility.forEach((fn) => fn());
  assert.ok(!api.paused);
  const copy = await harness(options).api.boot();
  assert.equal(copy.best[0], 1);
  assert.ok(copy.intro);
  const cloud = harness({ standalone: true, storage });
  assert.equal((await cloud.api.boot()).best[0], -1);
  assert.equal(cloud.reads(), 0);
  assert.equal(cloud.events.visibility, undefined);
});
