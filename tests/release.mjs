// Inspect the shipping ZIP itself, without unpacking it or evaluating its code.
// https://developers.google.com/youtube/gaming/playables/certification/requirements_stability
// https://developers.google.com/youtube/gaming/playables/reference/getting_started
// https://developers.google.com/youtube/gaming/playables/certification/requirements_privacydata
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

const zip = fileURLToPath(new URL('../release/Sakura-Academy-Playables.zip', import.meta.url));
const MiB = 1024 ** 2;
const unzip = (flag, ...args) =>
  execFileSync('unzip', [flag, zip, ...args], { maxBuffer: 30 * MiB, timeout: 8000 });
const names = unzip('-Z1').toString().trimEnd().split(/\r?\n/);
assert(names.length <= 8000, 'Too many bundle files');
assert.equal(new Set(names.map((n) => n.toLowerCase())).size, names.length, 'Duplicate paths');
const files = new Map();
const large = [];
let total = 0;
for (const name of names) {
  assert(/^[\w-][\w.-]*(\/[\w-][\w.-]*)*$/.test(name), 'Invalid bundle path ' + name);
  assert(/\.(html|js|css|webp|woff2|mp3|txt)$/.test(name), 'Review unexpected file ' + name);
  const data = unzip('-p', name);
  assert(data.length > 0 && data.length < 30 * MiB, 'Invalid file size ' + name);
  total += data.length;
  assert(total < 250 * MiB, 'Over the standard total size limit');
  if (data.length >= 512 * 1024) large.push(name);
  if (name.endsWith('.webp')) {
    assert.equal(data.toString('ascii', 0, 4), 'RIFF', name);
    assert.equal(data.toString('ascii', 8, 12), 'WEBP', name);
    assert.equal(data.readUInt32LE(4) + 8, data.length, name);
  }
  if (name.endsWith('.woff2')) {
    assert.equal(data.toString('ascii', 0, 4), 'wOF2', name);
    assert.equal(data.readUInt32BE(8), data.length, name);
  }
  if (name.endsWith('.mp3'))
    assert(
      data.toString('ascii', 0, 3) === 'ID3' || (data.readUInt16BE(0) & 0xffe0) === 0xffe0,
      name,
    );
  files.set(name, data);
}
// The complete uncompressed package gives a conservative budget for this game's
// initial assets. The actual transfer until gameReady is measured by YouTube.
assert(total < 15 * MiB, 'Exceeded our 15 MiB project budget');
const requireFile = (name) => {
  assert(files.has(name), 'Missing file or non-relative reference ' + name);
  return files.get(name);
};
const text = (name) => requireFile(name).toString('utf8');
const html = text('index.html');
const sdk = 'https://www.youtube.com/game_api/v1';
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
assert(scripts.length && scripts[0][1].trim() === 'src="' + sdk + '"', 'Load the SDK first');
for (const [, attrs, body] of scripts)
  assert(/\bsrc=/.test(attrs) && !body.trim(), 'Unexpected inline script');
const imports = scripts.map(([, attrs]) => attrs.match(/\bsrc=["']([^"']+)["']/i)?.[1]);
assert.deepEqual(imports, [
  sdk,
  'platform.js',
  'engine.js',
  'paint.js',
  'audio.js',
  'ui.js',
  'game.js',
]);
assert.equal(html.split(sdk).length, 2, 'The SDK must be loaded exactly once');
assert.match(html, /<meta\b[^>]*name=["']viewport["'][^>]*width=device-width/i);
for (const [, ref] of html.matchAll(/\b(?:src|href)=["']([^"']+)["']/gi))
  if (ref !== sdk) requireFile(ref);

// This game uses local assets, cloud saves and host lifecycle events. The
// browser tests also enforce the Playables CSP and intercept actual requests.
for (const name of names.filter((n) => /\.(js|css|html)$/.test(n))) {
  const code = name === 'index.html' ? html.replace(sdk, '') : text(name);
  if (name.endsWith('.js')) new Script(code, { filename: name });
  assert(!/(?:https?:|wss?:)\/\/|["'`]\s*\/\//i.test(code), name + ' external URL');
  assert.doesNotMatch(
    code,
    /\b(localStorage|sessionStorage|indexedDB|visibilitychange|visibilityState|document\.cookie|document\.hidden)\b/i,
    name + ' standalone API',
  );
  assert.doesNotMatch(
    code,
    /\b(XMLHttpRequest|WebSocket|EventSource|sendBeacon|serviceWorker|clipboard|geolocation|eval|window\.open)\b|<(iframe|form|a)(?:\s|>)|\bdownload\s*=/i,
    name + ' unexpected API or markup',
  );
  if (name.endsWith('.css'))
    for (const [, ref] of code.matchAll(/url\(\s*['"]?([^'"\s)]+)['"]?\s*\)/gi)) requireFile(ref);
}
const platform = text('platform.js');
for (const fn of [
  'firstFrameReady',
  'gameReady',
  'onPause',
  'onResume',
  'isAudioEnabled',
  'onAudioEnabledChange',
  'loadData',
  'saveData',
  'sendScore',
])
  assert(platform.includes('.' + fn + '('), 'Missing SDK call ' + fn);

// Dynamic scene and sound references do not appear in the HTML or CSS.
const ui = text('ui.js');
const worlds = ui.match(/const worldArt\s*=\s*\[([^\]]+)\]/)?.[1];
assert(worlds, 'Missing world artwork');
const scenes = [...worlds.matchAll(/['"]([\w-]+)['"]/g)].map((match) => match[1]);
assert.equal(scenes.length, 5);
const stories = ui.slice(ui.indexOf('const stories ='));
const pages = [...stories.matchAll(/\[\s*['"]([\w-]+)['"]\s*,\s*['"]/g)].map((m) => m[1]);
assert(pages.length > 0, 'Missing story artwork');
for (const key of [...scenes, ...pages, 'key', 'portrait']) requireFile('assets/' + key + '.webp');
for (const key of ['spring', 'finale', 'tones']) requireFile('assets/' + key + '.mp3');
for (const family of ['fraunces', 'kaushan-script', 'nunito-sans']) {
  const license = text('licenses/' + family + '.txt');
  assert.match(license, /Copyright/i);
  assert.match(license, /SIL Open Font License, Version 1\.1/i);
}
console.log('Release ZIP passed local checks', {
  files: names.length,
  bytes: statSync(zip).size,
  unpacked: total,
});
if (large.length) console.log('Files over the optional 512 KiB target', large);
