// Scenes — the v3 places (meadow, training lab, forge, neon city, newsroom, title skyline),
// painted at double resolution (ART_DENSITY) with light, depth and material detail.
// Painters are responsive: things stand on the ground line `g` and repeat or centre across the
// width, so a wide banner shows more of the place instead of an enlarged crop.
// `frame` 1 paints the ambient variation (art/ambient.ts).
import { ART_DENSITY, SCENE_H, SCENE_W, type FrameBuffer, type SceneId } from '../contracts/art';
import { createFrameBuffer, type PixelBuffer } from '../pixel/framebuffer';
import { PAL } from '../pixel/palette';
import { darken, ell, glow, lighten, mix, rr, slab, trap, vgrad } from '../pixel/paint';
import { rnd, txt } from '../pixel/primitives';
import { drawFire, drawGlitch, hireSign, labLed, newsLamp, nodeLit, windowLit, type AmbientFrame } from './ambient';

type SceneFn = (fb: PixelBuffer, w: number, h: number, frame: AmbientFrame) => void;

const WHITE = '#ffffff';

// ---- shared pieces ---------------------------------------------------------------------

/** Small stars, with an occasional four-point sparkle. */
function stars(fb: PixelBuffer, w: number, h: number, seed: number): void {
  const n = Math.round((w * h) / 420);
  for (let i = 0; i < n; i++) {
    const x = Math.floor(rnd(i + seed) * w);
    const y = Math.floor(rnd(i + seed + 70) * rnd(i + seed + 31) * h);
    const c = rnd(i + seed + 9) > 0.5 ? '#c9ccff' : '#7f86d8';
    fb.fill(x, y, 1, 1, c);
    if (i % 13 === 0) {
      fb.fill(x - 1, y, 3, 1, c);
      fb.fill(x, y - 1, 1, 3, c);
      fb.fill(x, y, 1, 1, WHITE);
    }
  }
}

function moon(fb: PixelBuffer, x: number, y: number, r: number): void {
  glow(fb, x, y, r * 4, r * 4, '#b7a6ff', 0.26, 6);
  ell(fb, x, y, r, r, '#f4ecd2');
  ell(fb, x - 1, y - 1, r - 2, r - 2, '#fffbe9');
  ell(fb, x - Math.round(r / 3), y - 2, 2, 2, '#e6dcbf');
  ell(fb, x + Math.round(r / 3), y + Math.round(r / 3), 3, 2, '#e6dcbf');
  fb.fill(x + 2, y - Math.round(r / 2), 2, 2, '#e6dcbf');
}

interface Skyline {
  base: number;
  minH: number;
  varH: number;
  body: string;
  seed: number;
  /** Chance that a window is lit; 0 = silhouette only. */
  lit: number;
  glass: readonly string[];
}

/** One row of buildings with roof details and tidy windows. */
function skyline(fb: PixelBuffer, w: number, o: Skyline, frame: AmbientFrame): void {
  let x = -6;
  for (let i = 0; x < w; i++) {
    const bw = 18 + Math.floor(rnd(i * 3.7 + o.seed) * 14);
    const bh = o.minH + Math.floor(rnd(i * 2.1 + o.seed) * o.varH);
    const y = o.base - bh;
    const c = mix(o.body, '#000000', rnd(i + o.seed) * 0.14);
    fb.fill(x, y, bw, bh, c);
    fb.fill(x, y, bw, 1, lighten(c, 0.2));
    fb.fill(x, y, 1, bh, lighten(c, 0.1));
    fb.fill(x + bw - 2, y, 2, bh, darken(c, 0.35));
    const roof = rnd(i * 5.3 + o.seed);
    if (roof > 0.72) {
      fb.fill(x + (bw >> 1), y - 9, 1, 9, c);
      fb.fill(x + (bw >> 1), y - 10, 1, 1, frame === 0 ? PAL.r : '#7a2a3c');
    } else if (roof > 0.42) {
      fb.fill(x + 4, y - 4, 8, 4, c);
      fb.fill(x + 4, y - 4, 8, 1, lighten(c, 0.2));
    } else if (roof > 0.25) {
      fb.fill(x + 3, y - 2, bw - 6, 2, c);
    }
    if (o.lit > 0) {
      const tint = o.glass[Math.floor(rnd(i * 8.1 + o.seed) * o.glass.length)] as string;
      for (let wy = 0; y + 5 + wy * 6 < o.base - 5; wy++) {
        for (let wx = 0; x + 4 + wx * 5 < x + bw - 5; wx++) {
          const on = windowLit(i + o.seed, wy, wx, o.lit, frame);
          fb.fill(x + 4 + wx * 5, y + 5 + wy * 6, 3, 3, on ? tint : lighten(c, 0.07));
          if (on) fb.fill(x + 4 + wx * 5, y + 5 + wy * 6, 3, 1, lighten(tint, 0.4));
        }
      }
    }
    x += bw + (rnd(i * 1.9 + o.seed) > 0.6 ? 3 : 0);
  }
}

/** Floorboards or tiles that spread towards the viewer. */
function floor(fb: PixelBuffer, w: number, g: number, h: number, near: string, far: string, line: string, gap: number): void {
  vgrad(fb, 0, g, w, h - g, [far, near], 3);
  const cx = w / 2;
  for (let k = -Math.ceil(w / gap); k <= w / gap; k++) {
    const at = (y: number): number => Math.round(cx + k * gap * (0.62 + (0.75 * (y - g)) / Math.max(1, h - g)));
    for (let y = g; y < h; y++) fb.fill(Math.min(at(y), at(y + 1)), y, Math.max(1, Math.abs(at(y + 1) - at(y))), 1, line);
  }
  for (let y = g + 5, d = 6; y < h; y += d, d += 4) fb.fill(0, y, w, 1, line);
}

// ---- meadow ----------------------------------------------------------------------------

function cloud(fb: PixelBuffer, x: number, y: number, s: number): void {
  for (const [dx, dy, r] of [[0, 0, 5], [7, -3, 7], [16, -1, 6], [23, 1, 4]] as const) ell(fb, x + dx * s, y + dy * s + 1, r * s, Math.round(r * 0.7 * s), '#cfe6ff');
  for (const [dx, dy, r] of [[0, 0, 5], [7, -3, 7], [16, -1, 6], [23, 1, 4]] as const) ell(fb, x + dx * s, y + dy * s - 1, r * s - 1, Math.round(r * 0.6 * s), WHITE);
}

function hills(fb: PixelBuffer, w: number, base: number, amp: number, fr: number, seed: number, c: string): void {
  for (let x = 0; x < w; x++) {
    const y = base - Math.round(amp * (Math.sin(x * fr + seed) * 0.55 + Math.sin(x * fr * 2.3 + seed * 1.7) * 0.25 + 0.5));
    fb.fill(x, y, 1, fb.h, c);
    fb.fill(x, y, 1, 2, lighten(c, 0.16));
  }
}

function tree(fb: PixelBuffer, x: number, y: number): void {
  fb.fill(x - 1, y - 6, 3, 7, PAL.N);
  ell(fb, x, y - 13, 8, 8, '#1f6b3a');
  ell(fb, x - 1, y - 15, 6, 6, '#2a8a4a');
  ell(fb, x - 3, y - 17, 3, 2, '#49b56a');
}

const meadow: SceneFn = (fb, w, h) => {
  const g = Math.round(h * 0.82);
  vgrad(fb, 0, 0, w, g, ['#2f7fe8', '#5aaaff', '#a6d6ff', '#dff1ff']);
  for (let x = 24, i = 0; x < w; x += 92, i++) cloud(fb, x, 18 + (i % 3) * 11, 1);
  hills(fb, w, g - 22, 34, 0.02, 1, '#6f9fd8');
  hills(fb, w, g - 10, 24, 0.03, 5, '#4a7fb8');
  hills(fb, w, g + 2, 14, 0.025, 3, '#2e9e5a');
  for (let x = 14, i = 0; x < w; x += 46, i++) tree(fb, x, g + 2 + (i % 3) * 3);
  hills(fb, w, g + 14, 8, 0.04, 8, '#2a8a4a');
  for (let i = 0; i < w / 5; i++) {
    const x = Math.floor(rnd(i) * w);
    const y = g + 14 + Math.floor(rnd(i + 40) * (h - g - 14));
    fb.fill(x, y, 1, 2, '#58c47a');
    if (i % 6 === 0) fb.fill(x + 1, y, 2, 2, i % 12 === 0 ? PAL.y : PAL.m);
  }
};

// ---- training lab ----------------------------------------------------------------------

function rack(fb: PixelBuffer, x: number, g: number, frame: AmbientFrame): void {
  const top = g - 96;
  slab(fb, x, top, 46, 98, '#21506a');
  fb.fill(x + 3, top + 4, 40, 88, '#0a1c28');
  for (let j = 0; j < 8; j++) {
    const y = top + 6 + j * 11;
    slab(fb, x + 5, y, 36, 9, '#17384b');
    for (let v = 0; v < 5; v++) fb.fill(x + 8 + v * 3, y + 3, 1, 4, '#0a1c28');
    for (let i = 0; i < 4; i++) {
      const c = labLed(x, i, j, frame);
      fb.fill(x + 25 + i * 4, y + 3, 2, 2, c);
      fb.fill(x + 25 + i * 4, y + 5, 2, 1, darken(c, 0.6));
    }
  }
  glow(fb, x + 23, top + 48, 34, 56, PAL.e, 0.07, 4);
}

/** The big screen: a small neural network learning, instead of random blocks. */
function trainingScreen(fb: PixelBuffer, cx: number, g: number, frame: AmbientFrame): void {
  const x = cx - 70;
  const y = g - 100;
  glow(fb, cx, y + 38, 116, 70, PAL.c, 0.16, 6);
  fb.fill(cx - 3, y + 76, 6, 20, '#17384b');
  rr(fb, x - 4, y - 4, 148, 84, '#2b5f7a', [3, 1]);
  fb.fill(x - 1, y - 3, 142, 1, '#5f9ab8');
  rr(fb, x, y, 140, 76, '#04141c', [2, 1]);
  for (let j = 2; j < 74; j += 3) fb.fill(x + 2, y + j, 136, 1, '#071b25');
  const layers = [3, 5, 5, 2];
  const at = (l: number, n: number): [number, number] => [x + 22 + l * 32, y + 32 + Math.round((n - ((layers[l] as number) - 1) / 2) * 11)];
  for (let l = 0; l < 3; l++) {
    for (let a = 0; a < (layers[l] as number); a++) {
      for (let b = 0; b < (layers[l + 1] as number); b++) {
        const [x0, y0] = at(l, a);
        const [x1, y1] = at(l + 1, b);
        const hot = nodeLit(l, a, frame) && nodeLit(l + 1, b, frame);
        for (let s = 0; s <= x1 - x0; s++) fb.fill(x0 + s, Math.round(y0 + ((y1 - y0) * s) / (x1 - x0)), 1, 1, hot ? '#2a9d8f' : '#0c2a34');
      }
    }
  }
  for (let l = 0; l < 4; l++) {
    for (let n = 0; n < (layers[l] as number); n++) {
      const [nx, ny] = at(l, n);
      const on = nodeLit(l, n, frame);
      if (on) glow(fb, nx, ny, 7, 7, PAL.e, 0.4, 3);
      ell(fb, nx, ny, 3, 3, on ? PAL.e : '#1d5f63');
      fb.fill(nx - 1, ny - 2, 2, 1, on ? '#d9ffe9' : '#3a8a8c');
    }
  }
  txt(fb, x + 6, y + 67, 'TRAIN', PAL.c);
  rr(fb, x + 32, y + 67, 100, 5, '#12404a', [1]);
  rr(fb, x + 32, y + 67, frame === 0 ? 66 : 70, 5, PAL.e, [1]);
}

const lab: SceneFn = (fb, w, h, frame) => {
  const g = Math.round(h * 0.7);
  const cx = Math.round(w / 2);
  vgrad(fb, 0, 0, w, g, ['#0c2230', '#12394c', '#17455a']);
  for (let x = cx % 48; x < w; x += 48) {
    fb.fill(x, 0, 1, g, '#0b2431');
    fb.fill(x + 1, 0, 1, g, '#1d4e64');
  }
  fb.fill(0, g - 106, w, 2, '#0b2431');
  // ceiling lights
  for (let x = cx % 96; x < w; x += 96) {
    trap(fb, 4, g - 4, x - 10, x + 10, x - 34, x + 34, 'rgba(160,240,255,0.035)');
    rr(fb, x - 14, 0, 28, 5, '#d8fbff', [0, 1]);
    glow(fb, x, 3, 34, 16, PAL.c, 0.3, 4);
  }
  for (let d = 98; d < cx + 50; d += 56) {
    rack(fb, cx - d - 46, g, frame);
    rack(fb, cx + d, g, frame);
  }
  trainingScreen(fb, cx, g, frame);
  floor(fb, w, g, h, '#07161f', '#0f2c3a', '#143a4b', 26);
  fb.fill(0, g, w, 2, '#2f7590');
  glow(fb, cx, g + 10, 110, 16, PAL.c, 0.16, 4);
  // conveyor of training examples
  const by = g + 20;
  for (let x = (cx % 46) - 30, i = 0; x < w; x += 46, i++) {
    const c = i % 2 ? '#d9a55f' : '#b8823f';
    slab(fb, x, by - 14, 18, 14, c);
    fb.fill(x + 8, by - 14, 3, 14, lighten(c, 0.35));
    fb.fill(x + 3, by - 6, 4, 3, '#f4ecd0');
  }
  slab(fb, 0, by, w, 9, '#3d5261');
  for (let x = cx % 14; x < w; x += 14) {
    ell(fb, x, by + 5, 2, 2, '#1a2831');
    fb.fill(x, by + 4, 1, 1, '#8fb0c2');
  }
  fb.fill(0, by + 9, w, 2, '#050f15');
};

// ---- forge -----------------------------------------------------------------------------

function anvil(fb: PixelBuffer, x: number, g: number): void {
  const c = '#4a5180';
  // stump
  slab(fb, x + 8, g - 4, 32, 18, '#5f3b25', 2);
  ell(fb, x + 24, g - 4, 16, 3, '#8f6240');
  ell(fb, x + 24, g - 4, 10, 2, '#7a5033');
  // foot, waist, face and horn
  fb.fill(x + 17, g - 19, 14, 8, darken(c, 0.12));
  trap(fb, g - 12, 8, x + 17, x + 31, x + 11, x + 37, c);
  rr(fb, x + 6, g - 28, 36, 10, c, [0, 0, 0, 0]);
  trap(fb, g - 28, 8, x - 10, x + 8, x + 4, x + 8, c);
  fb.fill(x - 10, g - 28, 52, 2, '#aab2e6');
  fb.fill(x + 6, g - 20, 36, 2, darken(c, 0.4));
  fb.fill(x + 41, g - 28, 1, 10, '#ffb066'); // rim light from the fire
}

function tools(fb: PixelBuffer, x: number, y: number): void {
  slab(fb, x, y, 74, 4, '#6b4a34');
  const metal = '#9a93a8';
  for (let i = 0; i < 4; i++) {
    const tx = x + 9 + i * 18;
    fb.fill(tx - 1, y + 4, 3, 2, '#2b1c16');
    const len = 20 + (i % 2) * 6;
    fb.fill(tx - 1, y + 6, 3, len, '#8a5f3f');
    fb.fill(tx - 1, y + 6, 1, len, '#b98558');
    if (i % 2) {
      rr(fb, tx - 4, y + 6 + len, 9, 8, metal, [2, 1]);
      fb.fill(tx - 1, y + 10 + len, 3, 4, '#2b1c16');
    } else {
      slab(fb, tx - 6, y + 6 + len, 13, 6, metal);
    }
  }
}

const forge: SceneFn = (fb, w, h, frame) => {
  const g = Math.round(h * 0.74);
  const cx = Math.round(w / 2);
  fb.fill(0, 0, w, g, '#20130f');
  // stone wall: muted, even blocks with a lit top edge
  for (let j = 0; j * 11 < g; j++) {
    for (let i = -1; i * 24 < w; i++) {
      const c = mix('#38261f', '#46302a', rnd(i * 5 + j * 9));
      const x = i * 24 + (j % 2 ? 12 : 0);
      fb.fill(x, j * 11, 23, 10, c);
      fb.fill(x, j * 11, 23, 1, lighten(c, 0.1));
      fb.fill(x, j * 11 + 9, 23, 1, darken(c, 0.3));
    }
  }
  vgrad(fb, 0, 0, w, 6, ['#140b09', '#20130f'], 3);
  // hearth: stone surround, arch, fire
  const top = g - 92;
  glow(fb, cx, g - 34, 190, 108, '#ff8a3a', 0.34, 8);
  slab(fb, cx - 62, top + 10, 124, g - top - 10, '#5d463d', 2);
  for (let j = 0; j < 7; j++) {
    for (const s of [-1, 1]) {
      const x = s < 0 ? cx - 61 : cx + 44;
      const c = mix('#6b5147', '#7d6054', rnd(j * 3 + s));
      slab(fb, x, top + 13 + j * 12, 17, 11, c);
    }
  }
  rr(fb, cx - 42, top + 22, 84, g - top - 22, '#140806', [14, 10, 8, 6, 5, 4, 3, 2, 2, 1, 1]);
  drawFire(fb, cx, g, frame);
  slab(fb, cx - 72, top, 144, 12, '#7a5a4b', 2);
  fb.fill(cx - 66, top + 12, 132, 3, '#2b1a15');
  slab(fb, cx - 10, top - 6, 20, 22, '#8d6a58', 2); // keystone
  // logs and grate
  for (let k = -2; k <= 2; k++) ell(fb, cx + k * 13, g - 3, 7, 3, k % 2 ? '#5a3320' : '#43251a');
  fb.fill(cx - 42, g - 1, 84, 2, '#0d0605');
  floor(fb, w, g, h, '#1c100c', '#38221a', '#150b08', 30);
  fb.fill(0, g, w, 2, '#6b4636');
  glow(fb, cx, g + 8, 120, 26, '#ff9a4a', 0.42, 6);
  anvil(fb, cx - 144, g + 10);
  tools(fb, cx + 86, g - 84);
  if (cx > 260) anvil(fb, cx + 226, g + 10);
  // barrels: under the tools, and on the far left of wide banners
  for (const x of [cx + 116, cx - 250]) {
    rr(fb, x, g - 22, 28, 32, '#6f4529', [2, 1]);
    for (let k = 0; k < 4; k++) fb.fill(x + 6 + k * 6, g - 21, 1, 30, '#54321d');
    fb.fill(x, g - 16, 28, 3, '#8a8296');
    fb.fill(x, g + 1, 28, 3, '#8a8296');
    ell(fb, x + 14, g - 22, 12, 2, '#3b5f8a');
  }
  // a few rising embers
  for (let i = 0; i < 26; i++) {
    const r = rnd(i * 3.1 + frame * 5);
    const x = cx + Math.round((rnd(i * 7.7) - 0.5) * 150);
    const y = Math.round(g - 8 - r * 96);
    fb.fill(x, y, 1, 1, i % 3 ? PAL.o : PAL.y);
    if (i % 6 === 0) fb.fill(x, y, 2, 2, PAL.y);
  }
};

// ---- neon city -------------------------------------------------------------------------

function lamp(fb: PixelBuffer, x: number, g: number): void {
  fb.fill(x, g - 44, 2, 46, '#2a1f5c');
  fb.fill(x, g - 44, 1, 46, '#5a49a8');
  fb.fill(x, g - 45, 12, 2, '#2a1f5c');
  fb.fill(x + 8, g - 43, 6, 2, '#fff2c2');
  trap(fb, g - 41, 43, x + 8, x + 14, x - 6, x + 28, 'rgba(255,226,150,0.07)');
  glow(fb, x + 11, g - 42, 12, 9, PAL.y, 0.4, 4);
}

function neonSign(fb: PixelBuffer, x: number, y: number, s: string, c: string): void {
  const hh = s.length * 7 + 5;
  glow(fb, x + 5, y + hh / 2, 18, hh / 2 + 12, c, 0.3, 5);
  rr(fb, x, y, 11, hh, darken(c, 0.2), [1]);
  fb.fill(x + 1, y + 1, 9, hh - 2, '#140a2e');
  for (let i = 0; i < s.length; i++) txt(fb, x + 4, y + 4 + i * 7, s.charAt(i), lighten(c, 0.35));
}

const city: SceneFn = (fb, w, h, frame) => {
  const g = Math.round(h * 0.8);
  const cx = Math.round(w / 2);
  vgrad(fb, 0, 0, w, g, ['#0b0726', '#1c1150', '#43207e', '#8a3a9a', '#d15c9c']);
  stars(fb, w, g * 0.6, 3);
  moon(fb, cx + 118, 28, 13);
  skyline(fb, w, { base: g, minH: 46, varH: 44, body: '#5a2f8c', seed: 40, lit: 0, glass: [PAL.y] }, frame);
  glow(fb, cx, g, w, 46, '#ff7ac0', 0.2, 6);
  skyline(fb, w, { base: g, minH: 34, varH: 52, body: '#2a1a66', seed: 11, lit: 0.34, glass: [PAL.y, '#ffb86b', PAL.b] }, frame);
  skyline(fb, w, { base: g, minH: 14, varH: 34, body: '#160d40', seed: 23, lit: 0.42, glass: [PAL.y, PAL.m, PAL.c] }, frame);
  hireSign(fb, cx, g - 84, frame);
  fb.fill(cx - 22, g - 54, 3, 54, '#221650');
  fb.fill(cx + 20, g - 54, 3, 54, '#221650');
  for (let d = 78; d < cx; d += 110) {
    neonSign(fb, cx - d, g - 58, 'CAFE', PAL.c);
    neonSign(fb, cx + d, g - 64, 'OPEN', PAL.y);
  }
  // wet street with a kerb, lane marks and neon reflections
  vgrad(fb, 0, g, w, h - g, ['#241a58', '#0f0a2e'], 3);
  fb.fill(0, g, w, 2, '#6a54c8');
  fb.fill(0, g + 5, w, 1, '#3b2c86');
  for (let i = 0; i < w / 9; i++) {
    const x = Math.floor(rnd(i * 1.7) * w);
    const c = [PAL.m, PAL.c, PAL.y, PAL.p][i % 4] as string;
    const p = mix('#1a1246', c, 0.4);
    const y = g + 8 + Math.floor(rnd(i * 4.3) * (h - g - 10));
    fb.fill(x, y, 4 + Math.floor(rnd(i) * 10), 1, p);
  }
  glow(fb, cx, g + 12, 56, 12, '#ff2e9a', 0.34, 5);
  for (let x = cx % 44; x < w; x += 44) fb.fill(x, g + 18, 20, 2, '#8f7cf0');
  for (let d = 50; d < cx + 20; d += 100) {
    lamp(fb, cx - d - 8, g + 2);
    lamp(fb, cx + d, g + 2);
  }
};

// ---- newsroom --------------------------------------------------------------------------

const BOOKS = ['#c9485b', '#3f8fc4', '#d9a832', '#8268c9', '#3aa870', '#d97a3a'] as const;

function bookshelf(fb: PixelBuffer, x: number, g: number): void {
  const top = g - 106;
  slab(fb, x, top, 70, 108, '#6b4429', 2);
  for (let r = 0; r < 4; r++) {
    const y = top + 5 + r * 26;
    fb.fill(x + 4, y, 62, 22, '#24140c');
    let bx = x + 6;
    for (let i = 0; bx < x + 60; i++) {
      const k = rnd(x + r * 9 + i);
      const bw = 4 + Math.floor(k * 4);
      if (rnd(x * 0.7 + r * 5 + i * 3) > 0.86) {
        bx += bw;
        continue;
      }
      const bh = 14 + Math.floor(rnd(x + r * 4 + i * 7) * 7);
      const c = BOOKS[Math.floor(rnd(i + r * 7 + x) * BOOKS.length)] as string;
      fb.fill(bx, y + 22 - bh, bw, bh, c);
      fb.fill(bx, y + 22 - bh, 1, bh, lighten(c, 0.3));
      fb.fill(bx + bw - 1, y + 22 - bh, 1, bh, darken(c, 0.4));
      fb.fill(bx + 1, y + 25 - bh, bw - 2, 2, lighten(c, 0.5));
      bx += bw;
    }
    fb.fill(x + 4, y + 22, 62, 2, '#96633d');
  }
}

/** Cork board: pinned clippings joined by red string. */
function corkBoard(fb: PixelBuffer, cx: number, y: number): void {
  const x = cx - 78;
  slab(fb, x, y, 156, 70, '#7a4f30', 3);
  fb.fill(x + 4, y + 4, 148, 62, '#c79f68');
  fb.fill(x + 4, y + 4, 148, 2, '#94703f');
  for (let i = 0; i < 150; i++) fb.fill(x + 5 + Math.floor(rnd(i) * 146), y + 7 + Math.floor(rnd(i + 200) * 57), 1, 1, i % 2 ? '#b58b55' : '#d6b07a');
  const notes: ReadonlyArray<readonly [number, number, number, number, string]> = [
    [10, 10, 26, 22, '#fbf7e6'], [46, 14, 20, 18, '#ffe07a'], [78, 9, 30, 24, '#fbf7e6'], [120, 12, 24, 20, '#a9dcff'],
    [18, 38, 24, 20, '#ffb3cf'], [56, 38, 32, 22, '#fbf7e6'], [106, 38, 26, 21, '#ffe07a'],
  ];
  for (const [nx, ny, nw, nh, c] of notes) {
    fb.fill(x + nx + 1, y + ny + 1, nw, nh, '#94703f');
    fb.fill(x + nx, y + ny, nw, nh, c);
    fb.fill(x + nx + 3, y + ny + 5, nw - 8, 2, darken(c, 0.55));
    for (let l = 0; l * 3 + 10 < nh - 2; l++) fb.fill(x + nx + 3, y + ny + 10 + l * 3, nw - 6 - (l % 2) * 5, 1, darken(c, 0.3));
  }
  const pins = notes.map(([nx, ny, nw]) => [x + nx + (nw >> 1), y + ny + 1] as const);
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [1, 5], [5, 6], [4, 5]] as const) {
    const [x0, y0] = pins[a] as readonly [number, number];
    const [x1, y1] = pins[b] as readonly [number, number];
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let s = 0; s <= n; s++) fb.fill(Math.round(x0 + ((x1 - x0) * s) / n), Math.round(y0 + ((y1 - y0) * s) / n), 1, 1, '#d63a52');
  }
  for (const [px, py] of pins) {
    fb.fill(px - 1, py - 1, 3, 3, PAL.r);
    fb.fill(px - 1, py - 1, 1, 1, '#ffd0d8');
  }
}

const news: SceneFn = (fb, w, h, frame) => {
  const g = Math.round(h * 0.74);
  const cx = Math.round(w / 2);
  vgrad(fb, 0, 0, w, g, ['#17332a', '#1f4739', '#275544']);
  for (let x = cx % 22; x < w; x += 22) fb.fill(x, 0, 8, g, 'rgba(255,255,255,0.025)');
  slab(fb, 0, g - 14, w, 14, '#4a3020', 2);
  // lit NEWS sign
  glow(fb, cx, g - 111, 50, 18, PAL.r, 0.4, 5);
  rr(fb, cx - 18, g - 117, 36, 13, '#7a1c2c', [1]);
  fb.fill(cx - 16, g - 115, 32, 9, '#e2485e');
  txt(fb, cx - 7, g - 113, 'NEWS', WHITE);
  corkBoard(fb, cx, g - 100);
  for (let d = 96; d < cx + 40; d += 84) {
    bookshelf(fb, cx - d - 70, g);
    bookshelf(fb, cx + d, g);
  }
  floor(fb, w, g, h, '#1d120b', '#3a2517', '#150c07', 30);
  fb.fill(0, g, w, 2, '#1a0f09');
  // desk with lamp, papers, mug and typewriter
  const dy = g - 6;
  slab(fb, cx - 104, dy, 208, 7, '#a5703f', 2);
  slab(fb, cx - 98, dy + 7, 196, 18, '#6f4426', 2);
  for (const x of [cx - 90, cx + 46]) {
    slab(fb, x, dy + 10, 44, 12, '#835230');
    fb.fill(x + 18, dy + 15, 8, 2, '#e0b36a');
  }
  newsLamp(fb, cx + 72, dy, frame);
  for (const [px, c] of [[-92, '#fbf7e6'], [-84, '#e9e2c8'], [26, '#fbf7e6']] as const) {
    trap(fb, dy - 3, 3, cx + px + 3, cx + px + 25, cx + px, cx + px + 22, c);
    fb.fill(cx + px + 5, dy - 2, 14, 1, '#9a937c');
  }
  slab(fb, cx - 52, dy - 9, 8, 9, '#4cc9ff');
  fb.fill(cx - 44, dy - 7, 2, 5, '#2a8fbd');
};

// ---- title skyline ---------------------------------------------------------------------

const title: SceneFn = (fb, w, h, frame) => {
  const g = Math.round(h * 0.86);
  vgrad(fb, 0, 0, w, g, ['#07051a', '#120b3c', '#2a1668', '#5a2a94', '#a8469c']);
  stars(fb, w, g * 0.75, 0);
  moon(fb, Math.round(w * 0.82), Math.round(h * 0.24), 12);
  skyline(fb, w, { base: g, minH: 26, varH: 44, body: '#3d2280', seed: 61, lit: 0, glass: [PAL.y] }, frame);
  glow(fb, Math.round(w / 2), g, Math.round(w * 0.7), 44, '#ff6bb5', 0.2, 6);
  skyline(fb, w, { base: g, minH: 20, varH: 46, body: '#1a1050', seed: 7, lit: 0.3, glass: [PAL.y, PAL.y, PAL.b] }, frame);
  skyline(fb, w, { base: g, minH: 8, varH: 22, body: '#0c0728', seed: 19, lit: 0.34, glass: [PAL.y, PAL.m] }, frame);
  // rooftop the cast stands on
  fb.fill(0, g, w, h - g, '#0d0826');
  fb.fill(0, g, w, 2, '#5b45b8');
  fb.fill(0, g + 2, w, 2, '#241758');
  for (let x = 6; x < w; x += 24) fb.fill(x, g + 7, 18, 1, '#1a1144');
  drawGlitch(fb, w, g, frame);
};

/** One painter per scene id. */
export const SC: Readonly<Record<SceneId, SceneFn>> = { meadow, lab, forge, city, news, title };

/**
 * Draw a scene. `w`×`h` are layout units (default 192×80); the framebuffer is ART_DENSITY times
 * larger. `frame` 1 = ambient variation (identical to 0 for 'meadow'). Unknown ids throw.
 */
export function drawScene(id: SceneId, w: number = SCENE_W, h: number = SCENE_H, frame: 0 | 1 = 0): FrameBuffer {
  const fn = SC[id];
  if (!fn) throw new Error(`unknown scene ${String(id)}`);
  const fb = createFrameBuffer(w * ART_DENSITY, h * ART_DENSITY);
  fn(fb, fb.w, fb.h, frame === 1 ? 1 : 0);
  return fb;
}
