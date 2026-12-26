// Draws the letters of every free typeface of the catalogue once, small, so the lettering of a logo can be
// compared with all of them in a second (ADR-053). Output: apps/worker/assets/typefaces.bin.gz.
//
// Sources (public, no key): the catalogue packages/ai/src/fonts/catalogue.json (Google Fonts, OFL or Apache) and the
// font files of Fontsource (https://api.fontsource.org, cdn.jsdelivr.net). Files are kept in a cache folder.
//
// Usage (from the repository root): node tools/references/typefaces.mjs <cache folder>
//
// Format, before gzip: "TYPE1", the length of the index (uint32, little endian), the index in UTF-8, one entry per
// line (cells in the height of H, letters, then one line per face: family, tab, weight), then for each face and each
// letter: width and height in eighths of a cell (two bytes, 0 when the letter is missing) and the ink of each cell
// from the top left, two cells per byte.
// A cell is a square of 1/cap of the height of H; a letter stands on the bottom of its lowest row.
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const { chromium } = createRequire(join(process.cwd(), 'apps/web/package.json'))(
  '@playwright/test',
);
const cache = process.argv[2];
if (cache === undefined)
  throw new Error('usage: node tools/references/typefaces.mjs <cache folder>');
mkdirSync(cache, { recursive: true });

const CAP = 12;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789&';
const WEIGHTS = [400, 700];

const { families } = JSON.parse(readFileSync('packages/ai/src/fonts/catalogue.json', 'utf8'));
const index = join(cache, 'fontsource.json');
if (!existsSync(index)) {
  const response = await fetch('https://api.fontsource.org/v1/fonts?subsets=latin');
  if (!response.ok) throw new Error(`fontsource: ${response.status}`);
  writeFileSync(index, await response.text());
}
const known = new Map(JSON.parse(readFileSync(index, 'utf8')).map((font) => [font.family, font]));

const jobs = families.flatMap(({ family }) => {
  const font = known.get(family);
  if (font === undefined) return [];
  const nearest = (goal) =>
    font.weights.reduce((best, w) => (Math.abs(w - goal) < Math.abs(best - goal) ? w : best));
  const style = font.styles.includes('normal') ? 'normal' : 'italic';
  return [...new Set(WEIGHTS.map(nearest))].map((weight) => ({
    family,
    weight,
    style,
    id: font.id,
  }));
});

async function fileOf({ id, weight, style }) {
  const file = join(cache, `${id}-${weight}.woff2`);
  if (!existsSync(file)) {
    const url = `https://cdn.jsdelivr.net/fontsource/fonts/${id}@latest/latin-${weight}-${style}.woff2`;
    const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) return null;
    writeFileSync(file, Buffer.from(await response.arrayBuffer()));
  }
  return readFileSync(file).toString('base64');
}

/** Runs in the page: the letters of a font file, in cells of 1/cap of the height of its H. */
async function drawn([file, letters, cap]) {
  const SIZE = 200;
  const [W, H, X, Y] = [640, 480, 160, 330];
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [W, H];
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const face = new FontFace(
    'drawn',
    Uint8Array.from(atob(file), (c) => c.charCodeAt(0)),
  );
  await face.load();
  document.fonts.clear();
  document.fonts.add(face);
  const inkOf = (letter, font) => {
    context.font = font;
    const box = context.measureText(letter);
    // Only the box of the letter is read, with a pixel around it: most of the canvas is empty.
    const x0 = Math.max(0, Math.floor(X - box.actualBoundingBoxLeft) - 1);
    const y0 = Math.max(0, Math.floor(Y - box.actualBoundingBoxAscent) - 1);
    const w = Math.min(W, Math.ceil(X + box.actualBoundingBoxRight) + 1) - x0;
    const h = Math.min(H, Math.ceil(Y + box.actualBoundingBoxDescent) + 1) - y0;
    if (!(w > 0 && h > 0)) return null;
    context.clearRect(x0, y0, w, h);
    context.fillText(letter, X, Y);
    const { data } = context.getImageData(x0, y0, w, h);
    context.clearRect(x0, y0, w, h);
    let [left, top, right, bottom] = [w, h, -1, -1];
    const ink = new Float64Array(w * h);
    for (let at = 0; at < ink.length; at += 1) {
      ink[at] = (data[at * 4 + 3] ?? 0) / 255;
      if (ink[at] < 0.5) continue;
      const [x, y] = [at % w, Math.floor(at / w)];
      [left, right] = [Math.min(left, x), Math.max(right, x)];
      [top, bottom] = [Math.min(top, y), Math.max(bottom, y)];
    }
    if (right < 0) return null;
    return {
      ink,
      stride: w,
      rows: h,
      left,
      top,
      width: right - left + 1,
      height: bottom - top + 1,
    };
  };
  const font = `${SIZE}px drawn, "Adobe Blank"`;
  const capital = inkOf('H', font);
  if (capital === null || capital.height < 40) return null;
  const cell = capital.height / cap;
  const bytes = [];
  for (const letter of letters) {
    // A letter the font lacks would be drawn by the browser with another one.
    const own = document.fonts.check(font, letter) ? inkOf(letter, font) : null;
    const [w, h] = own === null ? [0, 0] : [own.width / cell, own.height / cell];
    if (own === null || w > 31 || h > 31) {
      bytes.push(0, 0);
      continue;
    }
    bytes.push(Math.max(1, Math.round(w * 8)), Math.max(1, Math.round(h * 8)));
    const [columns, rows] = [Math.ceil(Math.round(w * 8) / 8), Math.ceil(Math.round(h * 8) / 8)];
    const cells = [];
    const floor = own.top + own.height;
    for (let row = 0; row < rows; row += 1)
      for (let column = 0; column < columns; column += 1) {
        // Mean ink of the cell, its partly covered pixels counted for what they cover.
        const [x0, x1] = [own.left + column * cell, own.left + (column + 1) * cell];
        const [y0, y1] = [floor - (rows - row) * cell, floor - (rows - row - 1) * cell];
        let sum = 0;
        for (let y = Math.max(0, Math.floor(y0)); y < Math.min(own.rows, y1); y += 1)
          for (let x = Math.floor(x0); x < Math.min(own.stride, x1); x += 1) {
            const part =
              (Math.min(x + 1, x1) - Math.max(x, x0)) * (Math.min(y + 1, y1) - Math.max(y, y0));
            sum += (own.ink[y * own.stride + x] ?? 0) * part;
          }
        cells.push(Math.round((sum / (cell * cell)) * 15));
      }
    for (let at = 0; at < cells.length; at += 2)
      bytes.push((cells[at] << 4) | (cells[at + 1] ?? 0));
  }
  document.fonts.delete(face);
  return bytes;
}

const browser = await chromium.launch({ channel: 'chrome' });
const faces = new Array(jobs.length).fill(null);
let next = 0;
await Promise.all(
  Array.from({ length: 3 }, async () => {
    const page = await browser.newPage();
    for (let rank = next++; rank < jobs.length; rank = next++) {
      const file = await fileOf(jobs[rank]);
      if (file === null) continue;
      faces[rank] = await page.evaluate(drawn, [file, LETTERS, CAP]).catch(() => null);
    }
  }),
);
await browser.close();

const kept = jobs.flatMap((job, rank) => (faces[rank] === null ? [] : [[job, faces[rank]]]));
const header = Buffer.from(
  [CAP, LETTERS, ...kept.map(([job]) => `${job.family}\t${job.weight}`)].join('\n'),
);
const length = Buffer.alloc(4);
length.writeUInt32LE(header.length);
const raw = Buffer.concat([
  Buffer.from('TYPE1'),
  length,
  header,
  ...kept.map(([, bytes]) => Buffer.from(bytes)),
]);
const packed = gzipSync(raw, { level: 9 });
mkdirSync('apps/worker/assets', { recursive: true });
writeFileSync('apps/worker/assets/typefaces.bin.gz', packed);
console.log(
  `${kept.length} faces of ${families.length} families, ${jobs.length - kept.length} unreadable,`,
);
console.log(`${(raw.length / 1e6).toFixed(1)} MB, ${(packed.length / 1e6).toFixed(1)} MB packed`);
