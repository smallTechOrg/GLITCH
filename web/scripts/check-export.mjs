#!/usr/bin/env node
// Export sanity (spec/roadmap.md → Scaffold Gate step 3). Fails loudly with every problem found.
//  - dist/index.html exists and contains GLITCH
//  - dist/.nojekyll exists (GitHub Pages must serve /_expo/)
//  - every /_expo/... asset referenced by any exported HTML exists and is non-empty
//  - the Press Start 2P font file is in dist/
//  - every page has the link-preview tags (og:url and og:image on the dist/CNAME domain,
//    twitter:card) and dist/og-image.png is a 1200×630 PNG (app/+html.tsx, scripts/og-image.mjs)
//  - every page links the favicon and the Apple touch icon, and dist serves both exactly as
//    web/public has them (Expo would generate a blurry favicon.ico if public/ had none)
//  - every route is pre-rendered (welcome, settings, 4×hero/story/complete, 9 game deep links)
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = resolve(fileURLToPath(new URL('..', import.meta.url)), 'dist');
const problems = [];
const fail = (m) => problems.push(m);

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
}

if (!existsSync(DIST)) {
  console.error(`check-export: ${DIST} does not exist. Run: cd web && npx expo export --platform web`);
  process.exit(1);
}
const files = walk(DIST);
const rel = (f) => relative(DIST, f).split('\\').join('/');

const index = join(DIST, 'index.html');
if (!existsSync(index)) fail('dist/index.html missing');
else if (!readFileSync(index, 'utf8').includes('GLITCH')) fail('dist/index.html does not contain "GLITCH"');
if (!existsSync(join(DIST, '.nojekyll'))) fail('dist/.nojekyll missing (copy web/public/.nojekyll)');

const cnameFile = join(DIST, 'CNAME');
const domain = existsSync(cnameFile) ? readFileSync(cnameFile, 'utf8').trim() : '';
if (!domain) fail('dist/CNAME missing or empty (copy web/public/CNAME)');
const OG_IMAGE = 'og-image.png';
const ogImageUrl = `https://${domain}/${OG_IMAGE}`;
const headTags = [
  `<meta property="og:url" content="https://${domain}/"`,
  `<meta property="og:image" content="${ogImageUrl}"`,
  '<meta name="twitter:card" content="summary_large_image"',
  '<link rel="icon" href="/favicon.ico"',
  '<link rel="apple-touch-icon" href="/apple-touch-icon.png"',
];
const ogImage = join(DIST, OG_IMAGE);
if (!existsSync(ogImage)) fail(`dist/${OG_IMAGE} missing (make it with scripts/og-image.mjs)`);
else {
  const png = readFileSync(ogImage);
  const size = png.length < 24 ? 'unreadable' : `${png.readUInt32BE(16)}×${png.readUInt32BE(20)}`;
  if (png.toString('latin1', 1, 4) !== 'PNG' || size !== '1200×630') fail(`dist/${OG_IMAGE} must be a 1200×630 PNG, got ${size}`);
}
const PUBLIC = resolve(DIST, '..', 'public');
for (const icon of ['favicon.ico', 'apple-touch-icon.png']) {
  const built = join(DIST, icon);
  if (!existsSync(built)) fail(`dist/${icon} missing (make it with scripts/icons.mjs)`);
  else if (!readFileSync(built).equals(readFileSync(join(PUBLIC, icon)))) fail(`dist/${icon} differs from web/public/${icon}`);
}

const htmlFiles = files.filter((f) => f.endsWith('.html'));
let assetRefs = 0;
for (const html of htmlFiles) {
  const text = readFileSync(html, 'utf8');
  for (const tag of headTags) if (!text.includes(tag)) fail(`${rel(html)} lacks ${tag}>`);
  for (const m of text.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const ref = m[1];
    if (!ref.startsWith('/_expo/')) continue;
    assetRefs++;
    const p = join(DIST, ref.slice(1).split('?')[0]);
    if (!existsSync(p)) fail(`${rel(html)} → ${ref} missing in dist`);
    else if (statSync(p).size === 0) fail(`${rel(html)} → ${ref} is empty`);
  }
}
if (assetRefs === 0) fail('no /_expo/ script references found in exported HTML');

const fonts = files.filter((f) => /PressStart2P.*\.(ttf|otf|woff2?)$/i.test(f));
if (fonts.length === 0) fail('Press Start 2P font file not found in dist/');
else if (fonts.every((f) => statSync(f).size === 0)) fail('Press Start 2P font file is empty');

const GAMES = { 1: ['m1g1', 'm1g2'], 2: ['m2g1', 'm2g2'], 3: ['m3g1', 'm3g2'], 4: ['m4g1', 'm4g2', 'm4g3'] };
const routes = ['welcome', 'settings', '+not-found'];
for (const [mod, games] of Object.entries(GAMES)) {
  routes.push(`module/${mod}/hero`, `module/${mod}/story`, `module/${mod}/complete`);
  for (const g of games) routes.push(`module/${mod}/game/${g}`);
}
for (const r of routes) {
  const ok = [`${r}.html`, `${r}/index.html`].some((p) => existsSync(join(DIST, p)));
  if (!ok) fail(`route not pre-rendered: /${r}`);
}

if (problems.length) {
  console.error(`check-export: FAILED (${problems.length})`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
console.log(
  `check-export: OK — ${htmlFiles.length} HTML pages, ${assetRefs} /_expo/ asset refs, font ${rel(fonts[0])}, ${routes.length} routes pre-rendered, .nojekyll present, share image ${ogImageUrl}, favicon + touch icon`,
);
