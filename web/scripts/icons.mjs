#!/usr/bin/env node
// App icons: the "G" of the GLITCH wordmark as pixel art — Press Start 2P's G in the logo's
// yellow, with its 1-font-pixel red drop shadow (src/ui/GlitchLogo.tsx). Every size is drawn at
// a whole-pixel scale, so nothing is resampled. No dependencies; run `node scripts/icons.mjs`.
//   public/favicon.ico            16, 32, 48 (served as-is: Expo skips favicon generation)
//   public/apple-touch-icon.png   180 (iOS home screen)
//   assets/icon.png               1024 app icon
//   assets/android-icon-*.png     adaptive icon layers: foreground, background, monochrome
//   assets/splash-icon.png        native splash image (on colors.bg, see app.config.ts)
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';

const out = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));

// Press Start 2P "G" (7×7), as the wordmark draws it.
const G = ['..#####', '.##....', '##.....', '##..###', '##...##', '.##..##', '..#####'];
// src/theme/tokens.ts: bg, ac, logoShadow; white for the monochrome mask.
const BG = [0x0d, 0x0a, 0x24];
const INK = [0xff, 0xd2, 0x3b];
const SHADOW = [0xb0, 0x2a, 0x45];
const WHITE = [0xff, 0xff, 0xff];

/**
 * One square icon. `scale` px per font pixel; `shadow` px offset of the red copy (0 for none);
 * `notch` cuts each corner of the background in a pixel staircase that many px deep.
 * The G and its shadow are centred together.
 */
function draw(size, { scale, shadow = scale, bg = null, notch = 0, ink = INK }) {
  const px = new Uint8Array(size * size * 4);
  const set = (x, y, [r, g, b]) => px.set([r, g, b, 255], (y * size + x) * 4);
  if (bg) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) set(x, y, bg);
  const foot = 7 * scale + shadow;
  const x0 = Math.round((size - foot) / 2);
  const y0 = Math.round((size - foot) / 2);
  const glyph = (dx, dy, color) => {
    G.forEach((row, r) => {
      [...row].forEach((c, col) => {
        if (c !== '#') return;
        for (let y = 0; y < scale; y++) for (let x = 0; x < scale; x++) set(x0 + dx + col * scale + x, y0 + dy + r * scale + y, color);
      });
    });
  };
  if (shadow) glyph(shadow, shadow, SHADOW);
  glyph(0, 0, ink);
  // Corners last, so nothing pokes into a cut corner.
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (Math.min(x, size - 1 - x) + Math.min(y, size - 1 - y) < notch) px.fill(0, (y * size + x) * 4, (y * size + x) * 4 + 4);
    }
  }
  return png(size, px);
}

/** RGBA → PNG (colour type 6, no filtering). */
function png(size, rgba) {
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) Buffer.from(rgba.buffer, y * size * 4, size * 4).copy(raw, y * (size * 4 + 1) + 1);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

/** PNG-compressed .ico (supported by every current browser). */
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, data }, i) => {
    const e = 6 + 16 * i;
    head[e] = size % 256;
    head[e + 1] = size % 256;
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(data.length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...images.map((i) => i.data)]);
}

// Favicons: the G nearly fills the tile at 16 px, where every pixel counts.
const favicons = [
  { size: 16, data: draw(16, { scale: 2, shadow: 1, bg: BG, notch: 1 }) },
  { size: 32, data: draw(32, { scale: 3, bg: BG, notch: 2 }) },
  { size: 48, data: draw(48, { scale: 5, bg: BG, notch: 3 }) },
];
const files = {
  'public/favicon.ico': ico(favicons),
  // iOS and Android round the corners of these themselves.
  'public/apple-touch-icon.png': draw(180, { scale: 18, bg: BG }),
  'assets/icon.png': draw(1024, { scale: 100, bg: BG }),
  // Adaptive icon: the system masks the 512 px layers; the G stays inside the 66 dp safe circle.
  'assets/android-icon-foreground.png': draw(512, { scale: 26 }),
  'assets/android-icon-background.png': draw(512, { scale: 0, shadow: 0, bg: BG }),
  'assets/android-icon-monochrome.png': draw(432, { scale: 26, shadow: 0, ink: WHITE }),
  'assets/splash-icon.png': draw(1024, { scale: 56 }),
};
for (const [path, data] of Object.entries(files)) {
  writeFileSync(out(path), data);
  console.log(`icons: ${path} (${Math.round(data.length / 102.4) / 10} KB)`);
}
