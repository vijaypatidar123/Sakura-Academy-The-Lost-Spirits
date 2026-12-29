import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const source = (f) => fs.readFileSync('game/' + f, 'utf8');
fs.mkdirSync('.work', { recursive: true });
const dest = fs.mkdtempSync(path.resolve('.work/build-'));
const files = fs
  .readdirSync('game', { recursive: true })
  .filter((name) => !name.split(path.sep).some((part) => part.startsWith('.')))
  .filter((name) => fs.statSync('game/' + name).isFile());
const data = { webp: {}, mp3: {}, woff2: {} };
for (const name of files) {
  assert(/^[a-zA-Z0-9/_\-.]+$/.test(name));
  const out = path.join(dest, name);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  if (name === 'index.html') {
    fs.writeFileSync(
      out,
      source(name).replace(
        '<!-- PLAYABLES_SDK -->',
        '<script src="https://www.youtube.com/game_api/v1"></script>',
      ),
    );
  } else if (name === 'platform.js') {
    const js = source(name).replace(/\/\* STANDALONE_START \*\/[\s\S]*?\/\* STANDALONE_END \*\//g, '');
    assert(!/localStorage|visibilitychange/.test(js));
    fs.writeFileSync(out, js);
  } else {
    fs.copyFileSync('game/' + name, out);
  }
  const ext = path.extname(name).slice(1);
  if (ext in data) {
    const type = { mp3: 'audio/mpeg', webp: 'image/webp', woff2: 'font/woff2' }[ext];
    data[ext][path.parse(name).name] =
      'data:' + type + ';base64,' + fs.readFileSync(out).toString('base64');
  }
}
let total = 0;
for (const file of files) {
  const n = fs.statSync(path.join(dest, file)).size;
  assert(n < 30 * 1024 ** 2);
  total += n;
}
assert(total < 15 * 1024 ** 2 && files.length <= 8000);
fs.mkdirSync('release', { recursive: true });
const zip = path.resolve('release/Sakura-Academy-Playables.zip');
execFileSync('zip', ['-Xq', 'bundle.zip', ...files], { cwd: dest });
fs.renameSync(path.join(dest, 'bundle.zip'), zip);
execFileSync('unzip', ['-tq', zip]);
const css = source('style.css').replace(
  /url\(assets\/(\w+)\.(\w+)\)/g,
  (_, n, ext) => 'url(' + data[ext][n] + ')',
);
const inline = source('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + css + '</style>')
  .replace(
    '<!-- PLAYABLES_SDK -->',
    () =>
      '<script>window.BundledAudio=' +
      JSON.stringify(data.mp3) +
      ';window.BundledArt=' +
      JSON.stringify(data.webp) +
      '</script>',
  )
  .replace(
    /<script src="([\w.]+)"><\/script>/g,
    (_, name) => '<script>\n' + source(name) + '\n</script>',
  );
fs.writeFileSync('release/Sakura-Academy.html', inline);
const readme = files
  .filter((f) => f.startsWith('licenses/'))
  .map((f) => source(f))
  .join('\n');
fs.appendFileSync('release/Sakura-Academy.html', '\n<!--\n' + readme.replaceAll('--', '—') + '\n-->');
console.log(files.length, 'files,', total, 'uncompressed bytes,', fs.statSync(zip).size, 'ZIP bytes');
fs.rmSync(dest, { recursive: true });
