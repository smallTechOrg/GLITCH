#!/usr/bin/env node
// Social share image (Open Graph / X card, linked from app/+html.tsx): renders the real welcome
// banner (GLITCH wordmark, subtitle, the cast on the night skyline) and crops its centre to
// 1200×630 → web/public/og-image.png. Run it against a served export:
//   cd web && npx expo export --platform web && node scripts/serve-export.mjs   (terminal 1)
//   cd web && node scripts/og-image.mjs [url]                                   (terminal 2)
// url defaults to http://127.0.0.1:$GLITCH_WEB_PORT/ (port 8090; a fresh browser sees Welcome). Reduced motion keeps
// the logo and the sprites still, so the image does not depend on the moment it is taken.
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../public/og-image.png', import.meta.url));
const URL_ARG = process.argv[2] ?? `http://127.0.0.1:${process.env.GLITCH_WEB_PORT ?? 8090}/`;
const W = 1200; // 1.91:1, the size Open Graph and X large cards expect
const H = 630;
// Wide enough that the banner reaches its 380 px max height and the cast sits well inside the crop.
const VIEWPORT = { width: 1400, height: 1000 };

/** The banner's inner box (inside its border), in CSS px. */
async function bannerBox(page) {
  await page.goto(URL_ARG, { waitUntil: 'networkidle' });
  await page.getByTestId('welcome-logo').waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500); // let the scene and sprites paint
  return page.evaluate(() => {
    const banner = document.querySelector('[data-testid="welcome-logo"]').parentElement.parentElement;
    const r = banner.getBoundingClientRect();
    const b = parseFloat(getComputedStyle(banner).borderTopWidth) || 0;
    return { x: r.left + b, y: r.top + b, width: r.width - 2 * b, height: r.height - 2 * b };
  });
}

const browser = await chromium.launch();
let png;
try {
  // Pass 1 measures the banner; pass 2 renders at the pixel ratio that maps its height to H
  // (+2 px, so H whole rows fit inside the border wherever its edges fall on the pixel grid).
  const measure = await browser.newPage({ viewport: VIEWPORT, reducedMotion: 'reduce' });
  const scale = (H + 2) / (await bannerBox(measure)).height;
  const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: scale, reducedMotion: 'reduce' });
  const box = await bannerBox(page);
  if (W / scale > box.width) throw new Error(`banner ${box.width}px is too narrow for a ${W}×${H} crop`);
  // A full-viewport shot maps 1:1 to device pixels; a `clip` is rounded in CSS px and drifts.
  // Cut the exact W×H out of it on a canvas (same-size draw, so no resampling).
  const shot = await page.screenshot();
  const left = Math.round((box.x + box.width / 2) * scale - W / 2);
  const top = Math.ceil(box.y * scale);
  if (top + H > (box.y + box.height) * scale) throw new Error('the crop would include the banner border');
  const dataUrl = await (await browser.newPage()).evaluate(
    async ({ src, left, top, W, H }) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      canvas.getContext('2d').drawImage(img, left, top, W, H, 0, 0, W, H);
      return canvas.toDataURL('image/png');
    },
    { src: `data:image/png;base64,${shot.toString('base64')}`, left, top, W, H },
  );
  png = Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64');
} finally {
  await browser.close();
}

const [w, h] = [png.readUInt32BE(16), png.readUInt32BE(20)];
if (w !== W || h !== H) throw new Error(`rendered ${w}×${h}, expected ${W}×${H}`);
writeFileSync(OUT, png);
console.log(`og-image: ${OUT} (${w}×${h}, ${Math.round(png.length / 1024)} KB) from ${URL_ARG}`);
