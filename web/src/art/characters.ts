// Characters, drawn at double resolution (ART_DENSITY): people 48×64, NOVA 48×56.
// The cast, colours, hair styles and accessories are v3's; the drawing adds rounded shapes,
// shading, hair highlights, collars, cuffs and shoe soles. Light comes from the upper left.
// Frames:
//   idle  — eyes open
//   blink — eyes closed (SCOUT: goggle lenses shutter, eyes are behind them)
//   talk  — mouth open (NOVA: voice light in the visor)
//   think — NOVA only: antenna light cycles 3 colours, eyes scan left/centre/right by `tick`
import type { CharacterId } from '../contracts/ids';
import { ART_DENSITY, CHAR_H, CHAR_W, NOVA_H, type CharFrame, type FrameBuffer } from '../contracts/art';
import { createFrameBuffer, type PixelBuffer } from '../pixel/framebuffer';
import { PAL } from '../pixel/palette';
import { darken, ell, glow, inked, lighten, mix, rr, trap } from '../pixel/paint';
import { characterLook, type Look } from '../content/heroes';

/** Character colours that are not in PAL, named so every art colour has one definition. */
export const CHAR_PAL = {
  cape: '#4a2a9e',
  shoe: '#3d3566',
  sole: '#c9d2ff',
  blush: '#ff8fa3',
  mouth: '#8a2f3f',
  tongue: '#ff8fa3',
  shieldFace: '#c9d2ff',
  white: '#ffffff',
  novaBody: '#dfe5fd',
  novaVisor: '#0b0f2a',
  novaVisorLit: '#1b2556',
} as const;

/** NOVA 'think' antenna light, one colour per tick (red → yellow → teal). */
export const NOVA_THINK_COLORS = [PAL.r, PAL.y, PAL.c] as const;

const K = PAL.k;
const W = CHAR_W * ART_DENSITY;
const H = CHAR_H * ART_DENSITY;
const NH = NOVA_H * ART_DENSITY;

/** Normalise any tick to 0..2. */
export function thinkTick(tick: number): 0 | 1 | 2 {
  const t = Number.isFinite(tick) ? Math.floor(tick) : 0;
  return (((t % 3) + 3) % 3) as 0 | 1 | 2;
}

/** Very dark hair gets a violet sheen, so it never reads as a flat black block. */
const sheen = (c: string): string => mix(c, '#a99cff', 0.34);

function drawBehind(fb: PixelBuffer, o: Look): void {
  if (o.acc === 'cape') {
    const c = CHAR_PAL.cape;
    trap(fb, 28, 29, 11, 37, 7, 41, c);
    trap(fb, 30, 27, 11, 14, 7, 12, lighten(c, 0.16));
    trap(fb, 30, 27, 34, 37, 36, 41, darken(c, 0.35));
    fb.fill(7, 55, 34, 2, darken(c, 0.3));
  }
  if (o.hs === 'long') {
    rr(fb, 10, 8, 28, 32, o.hair, [4, 2, 1, 1]);
    rr(fb, 11, 14, 2, 20, lighten(o.hair, 0.16), [0]);
    fb.fill(35, 14, 2, 22, darken(o.hair, 0.4));
  }
}

function drawLegs(fb: PixelBuffer, o: Look): void {
  const lo = darken(o.bot, 0.3);
  fb.fill(15, 45, 18, 4, o.bot);
  for (const x of [15, 25]) {
    fb.fill(x, 47, 8, 10, o.bot);
    fb.fill(x, 47, 2, 10, lighten(o.bot, 0.14));
    fb.fill(x + 6, 47, 2, 10, lo);
    rr(fb, x - 1, 56, 9, 6, CHAR_PAL.shoe, [2, 1]);
    fb.fill(x + 1, 57, 4, 1, lighten(CHAR_PAL.shoe, 0.35));
    fb.fill(x - 1, 61, 9, 1, CHAR_PAL.sole);
  }
}

function drawTorso(fb: PixelBuffer, o: Look): void {
  const hi = lighten(o.top, 0.28);
  const lo = darken(o.top, 0.22);
  const seam = darken(o.top, 0.42);
  // arms
  for (const x of [7, 35]) {
    rr(fb, x, 29, 6, 14, o.top, [2, 1]);
    fb.fill(x + 1, 31, 1, 9, hi);
    fb.fill(x + 4, 31, 2, 10, lo);
    fb.fill(x, 40, 6, 2, seam);
    rr(fb, x, 42, 6, 5, o.skin, [1]);
    fb.fill(x + 4, 43, 1, 3, darken(o.skin, 0.2));
  }
  // body
  rr(fb, 13, 28, 22, 19, o.top, [3, 1]);
  fb.fill(14, 31, 2, 12, hi);
  fb.fill(31, 30, 4, 15, lo);
  fb.fill(13, 31, 1, 14, seam);
  fb.fill(34, 31, 1, 14, seam);
  fb.fill(23, 32, 1, 12, lo);
  fb.fill(24, 32, 1, 12, hi);
  fb.fill(13, 44, 22, 3, lo);
  fb.fill(13, 44, 22, 1, seam);
  // collar and neck
  trap(fb, 28, 4, 18, 30, 22, 26, hi);
  fb.fill(21, 25, 6, 4, darken(o.skin, 0.24));
  trap(fb, 28, 3, 21, 27, 23, 25, o.skin);
}

function drawHead(fb: PixelBuffer, o: Look, frame: CharFrame): void {
  const lo = darken(o.skin, 0.16);
  // ears
  rr(fb, 12, 16, 3, 6, o.skin, [1]);
  rr(fb, 33, 16, 3, 6, lo, [1]);
  rr(fb, 14, 6, 20, 21, o.skin, [4, 2, 1, 1]);
  fb.fill(31, 10, 2, 13, lo);
  fb.fill(17, 25, 14, 1, lo);
  fb.fill(16, 9, 1, 8, lighten(o.skin, 0.2));
  // eyes: 3 wide with a white catch-light; a blink closes them to a lash line
  for (const x of [18, 27]) {
    if (frame === 'blink') {
      fb.fill(x - 1, 19, 5, 1, K);
    } else {
      rr(fb, x, 15, 3, 5, K, [0]);
      fb.fill(x, 15, 1, 2, CHAR_PAL.white);
      fb.fill(x + 2, 19, 1, 1, '#4a3f78');
    }
    fb.fill(x - 1, 13, 5, 1, mix(darken(o.skin, 0.4), o.hair, 0.5));
  }
  fb.fill(15, 21, 3, 2, mix(o.skin, CHAR_PAL.blush, 0.6));
  fb.fill(30, 21, 3, 2, mix(o.skin, CHAR_PAL.blush, 0.6));
  fb.fill(24, 19, 1, 2, lo);
  // mouth: a small smile; talk opens it
  if (frame === 'talk') {
    rr(fb, 22, 22, 5, 3, CHAR_PAL.mouth, [0]);
    fb.fill(23, 24, 3, 1, CHAR_PAL.tongue);
  } else {
    fb.fill(22, 23, 5, 1, CHAR_PAL.mouth);
    fb.fill(21, 22, 1, 1, CHAR_PAL.mouth);
    fb.fill(27, 22, 1, 1, CHAR_PAL.mouth);
  }
}

/** Shared front hair: crown, parted fringe, sideburns and a band of shine. */
function fringe(fb: PixelBuffer, h: string): void {
  const hi = sheen(h);
  rr(fb, 12, 3, 24, 9, h, [5, 3, 2, 1, 0, 0]);
  fb.fill(12, 8, 24, 3, h);
  trap(fb, 11, 3, 12, 22, 12, 17, h);
  trap(fb, 11, 2, 22, 36, 26, 36, h);
  fb.fill(12, 11, 3, 6, h);
  fb.fill(33, 11, 3, 6, darken(h, 0.2));
  fb.fill(17, 5, 9, 1, hi);
  fb.fill(15, 6, 7, 1, hi);
  fb.fill(14, 7, 3, 1, hi);
}

function drawHair(fb: PixelBuffer, o: Look): void {
  const h = o.hair;
  const hi = lighten(h, 0.3);
  const lo = darken(h, 0.25);
  switch (o.hs) {
    case 'bun':
      ell(fb, 24, 2, 5, 3, h);
      fb.fill(21, 1, 3, 1, sheen(h));
      fringe(fb, h);
      fb.fill(20, 4, 8, 1, PAL.m);
      break;
    case 'short':
    case 'long':
      fringe(fb, h);
      break;
    case 'spiky':
      trap(fb, 1, 8, 13, 14, 12, 21, h);
      trap(fb, 0, 9, 21, 22, 17, 28, h);
      trap(fb, 0, 9, 30, 31, 24, 34, h);
      trap(fb, 3, 7, 36, 37, 29, 36, h);
      fringe(fb, h);
      trap(fb, 2, 5, 21, 22, 19, 22, hi);
      trap(fb, 2, 5, 30, 31, 27, 30, hi);
      fb.fill(30, 9, 5, 2, lo);
      break;
    case 'helmet':
      rr(fb, 11, 2, 26, 11, h, [7, 4, 2, 1, 1]);
      fb.fill(11, 10, 26, 3, h);
      fb.fill(11, 12, 4, 10, h);
      fb.fill(33, 12, 4, 10, lo);
      fb.fill(14, 21, 1, 1, lo);
      fb.fill(11, 12, 26, 1, lo);
      fb.fill(16, 5, 5, 1, hi);
      fb.fill(14, 6, 4, 2, hi);
      fb.fill(31, 5, 4, 7, lo);
      rr(fb, 21, 0, 6, 11, PAL.y, [1]);
      fb.fill(22, 1, 1, 8, lighten(PAL.y, 0.5));
      fb.fill(25, 1, 2, 9, PAL.Y);
      break;
    case 'hat':
      rr(fb, 14, 0, 20, 9, h, [3, 1, 0]);
      fb.fill(22, 0, 4, 1, lo);
      fb.fill(16, 1, 2, 5, hi);
      fb.fill(30, 2, 4, 6, lo);
      fb.fill(14, 6, 20, 3, PAL.y);
      fb.fill(14, 8, 20, 1, PAL.Y);
      rr(fb, 7, 9, 34, 4, h, [2, 0]);
      fb.fill(10, 9, 20, 1, hi);
      fb.fill(9, 12, 30, 1, lo);
      fb.fill(14, 13, 2, 4, '#4a2d1c');
      fb.fill(32, 13, 2, 4, '#3a2216');
      break;
  }
}

function drawAccessory(fb: PixelBuffer, o: Look, frame: CharFrame): void {
  if (o.acc === 'goggles') {
    const open = frame !== 'blink';
    fb.fill(12, 15, 24, 4, PAL.Y);
    for (const x of [15, 25]) {
      rr(fb, x, 13, 9, 8, PAL.y, [2, 1]);
      fb.fill(x + 2, 13, 4, 1, lighten(PAL.y, 0.5));
      rr(fb, x + 1, 14, 7, 6, open ? PAL.c : PAL.Y, [1]);
      if (open) {
        fb.fill(x + 2, 17, 5, 2, '#2fa8b8');
        fb.fill(x + 2, 15, 2, 2, CHAR_PAL.white);
        fb.fill(x + 5, 17, 1, 1, CHAR_PAL.white);
      } else {
        fb.fill(x + 1, 17, 7, 1, darken(PAL.Y, 0.4));
      }
    }
  }
  if (o.acc === 'cape') {
    rr(fb, 21, 28, 6, 5, PAL.y, [1]);
    fb.fill(22, 29, 2, 1, lighten(PAL.y, 0.6));
    fb.fill(21, 32, 5, 1, PAL.Y);
  }
}

/** Items held in front of the body get their own outline, so they read as separate objects. */
function drawHeld(fb: PixelBuffer, o: Look): void {
  if (o.acc === 'shield') {
    const rim = '#8f9be0';
    rr(fb, 1, 30, 14, 13, rim, [1]);
    trap(fb, 43, 8, 1, 15, 6, 10, rim);
    rr(fb, 2, 31, 12, 11, CHAR_PAL.shieldFace, [1]);
    trap(fb, 42, 7, 2, 14, 6, 10, CHAR_PAL.shieldFace);
    fb.fill(8, 32, 6, 11, '#a9b5f0');
    fb.fill(6, 34, 4, 9, PAL.r);
    fb.fill(4, 36, 8, 4, PAL.r);
    fb.fill(6, 34, 1, 9, lighten(PAL.r, 0.35));
  }
  if (o.acc === 'orb') {
    ell(fb, 41, 42, 5, 5, PAL.y);
    ell(fb, 41, 43, 4, 3, PAL.o);
    ell(fb, 40, 41, 3, 3, PAL.y);
    fb.fill(38, 39, 2, 2, CHAR_PAL.white);
  }
}

function drawPerson(fb: PixelBuffer, o: Look, frame: CharFrame): void {
  const layer = (paint: (l: PixelBuffer) => void): void => {
    const l = createFrameBuffer(W, H);
    paint(l);
    inked(fb, l, K);
  };
  layer((l) => drawBehind(l, o));
  layer((l) => {
    drawLegs(l, o);
    drawTorso(l, o);
  });
  layer((l) => {
    drawHead(l, o, frame);
    drawHair(l, o);
    drawAccessory(l, o, frame);
  });
  layer((l) => drawHeld(l, o));
}

function drawNova(fb: PixelBuffer, frame: CharFrame, tick: number): void {
  const thinking = frame === 'think';
  const t = thinkTick(tick);
  const body = CHAR_PAL.novaBody;
  const lo = mix(body, PAL.G, 0.35);
  const light = thinking ? NOVA_THINK_COLORS[t] : PAL.r;
  const layer = (paint: (l: PixelBuffer) => void): void => {
    const l = createFrameBuffer(W, NH);
    paint(l);
    inked(fb, l, K);
  };
  layer((l) => {
    // feet, arms, body
    for (const x of [14, 26]) {
      rr(l, x, 49, 8, 5, PAL.g, [2, 1]);
      l.fill(x + 1, 53, 6, 1, PAL.G);
    }
    rr(l, 10, 39, 5, 9, PAL.g, [2, 1]);
    rr(l, 33, 39, 5, 9, PAL.G, [2, 1]);
    rr(l, 15, 37, 18, 13, body, [2, 1]);
    l.fill(29, 38, 4, 11, lo);
    l.fill(16, 47, 16, 2, lo);
    rr(l, 20, 40, 8, 7, CHAR_PAL.novaVisor, [1]);
    rr(l, 22, 42, 4, 3, PAL.c, [0]);
    l.fill(22, 42, 2, 1, CHAR_PAL.white);
  });
  layer((l) => {
    // antenna, ear pods, head
    l.fill(23, 6, 2, 9, PAL.g);
    rr(l, 21, 1, 6, 6, light, [1]);
    l.fill(22, 2, 2, 2, lighten(light, 0.7));
    rr(l, 5, 20, 5, 11, PAL.g, [1]);
    l.fill(6, 22, 1, 7, lighten(PAL.g, 0.5));
    rr(l, 38, 20, 5, 11, PAL.G, [1]);
    rr(l, 9, 13, 30, 23, body, [4, 2, 1, 1]);
    l.fill(15, 14, 16, 1, CHAR_PAL.white);
    l.fill(36, 17, 2, 15, lo);
    l.fill(13, 34, 22, 1, lo);
    rr(l, 12, 18, 24, 14, CHAR_PAL.novaVisor, [2, 1]);
    trap(l, 19, 5, 27, 33, 23, 29, CHAR_PAL.novaVisorLit);
    if (frame === 'blink') {
      l.fill(16, 26, 6, 1, PAL.c);
      l.fill(26, 26, 6, 1, PAL.c);
    } else {
      const dx = thinking ? (t - 1) * 2 : 0; // think: eyes scan left / centre / right
      for (const x of [16, 26]) {
        rr(l, x + dx, 21, 6, 6, PAL.c, [1]);
        l.fill(x + dx + 1, 22, 2, 2, CHAR_PAL.white);
        l.fill(x + dx + 1, 26, 4, 1, '#2fa8b8');
      }
    }
    if (frame === 'talk') rr(l, 21, 28, 6, 3, PAL.c, [1]);
  });
  glow(fb, 24, 43, 7, 6, PAL.c, 0.12, 3);
}

/**
 * Draw one character frame: 48×64 for people, 48×56 for NOVA ('n').
 * `tick` (any integer, normalised to 0..2) selects the step of NOVA 'think'.
 * 'think' on a person renders their idle frame (contract: 'think' only for 'n').
 */
export function drawCharacter(id: CharacterId, frame: CharFrame = 'idle', tick = 0): FrameBuffer {
  if (id === 'n') {
    const fb = createFrameBuffer(W, NH);
    drawNova(fb, frame, tick);
    return fb;
  }
  const fb = createFrameBuffer(W, H);
  const look = characterLook(id);
  if (!look) throw new Error(`no look for character ${String(id)}`);
  drawPerson(fb, look, frame === 'think' ? 'idle' : frame);
  return fb;
}
