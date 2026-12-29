// Export the approved key art at the sizes requested by the Playables portal.
// node tools/listing.mjs [1920x1080.jpg 1440x1440.jpg 1000x1400.jpg]
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(new URL('../concept/production/package.json', import.meta.url));
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const source = await loadImage(fileURLToPath(new URL('../concept/art/key.png', import.meta.url)));
const directory = new URL('../release/listing/', import.meta.url);
await mkdir(directory, { recursive: true });

// Keep Koma and Mio facing each other in wide and square frames.
// Narrow frames center Koma, Mio's palm and the academy clock tower.
function frame(ratio) {
  const wide = ratio >= 1.46;
  const portrait = ratio < 0.95;
  const focusX = (portrait ? 0.414 : wide ? 0.625 : 0.561) * source.width;
  const height = Math.min(source.height * (wide ? 0.835 : 1), source.width / ratio);
  const width = height * ratio;
  const left = Math.max(0, Math.min(source.width - width, focusX - width / 2));
  return [left, (source.height - height) * 0.15, width, height];
}

const defaults = ['1920x1080.jpg', '1440x1440.jpg', '1000x1400.jpg'];
for (const spec of process.argv.length > 2 ? process.argv.slice(2) : defaults) {
  const match = /^(\d+)x(\d+)\.(jpg|png)$/.exec(spec);
  if (!match) throw Error('Specify exact sizes like 1440x1440.jpg or 1000x1400.png');
  const [, w, h, ext] = match;
  const width = Number(w);
  const height = Number(h);
  if (Math.min(width, height) < 1 || Math.max(width, height) > 8192) {
    throw Error('Use dimensions between 1 and 8192 pixels.');
  }
  const canvas = createCanvas(width, height);
  const context = canvas.getContext('2d', { alpha: false });
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, ...frame(width / height), 0, 0, width, height);
  const bytes = ext === 'jpg' ? canvas.toBuffer('image/jpeg', 95) : canvas.toBuffer('image/png');
  const image = await loadImage(bytes);
  if (image.width !== width || image.height !== height) throw Error('Thumbnail size mismatch');
  const name = 'sakura-' + spec;
  await writeFile(new URL(name, directory), bytes);
  console.log(name, bytes.length + ' bytes');
}
