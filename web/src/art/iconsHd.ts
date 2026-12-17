// Hand-drawn 24×24 versions of the icons whose v3 12×12 grid loses its shape when doubled.
// Same subjects and colours as v3. Each painter fills a layer; `iconHd` adds the ink outline.
import type { IconId } from '../contracts/art';
import { createFrameBuffer, type PixelBuffer } from '../pixel/framebuffer';
import { PAL } from '../pixel/palette';
import { darken, ell, inked, lighten, rr, slab, trap } from '../pixel/paint';

type Paint = (l: PixelBuffer) => void;
const W = '#ffffff';
const STEEL = PAL.g;

const HD: Partial<Record<IconId, Paint>> = {
  trophy: (l) => {
    for (const x of [2, 16]) {
      rr(l, x, 4, 6, 8, PAL.Y, [1]);
      l.fill(x + 2, 6, 2, 4, PAL.k);
    }
    rr(l, 6, 2, 12, 12, PAL.y, [0, 0, 0, 0]);
    trap(l, 11, 4, 6, 18, 9, 15, PAL.y);
    l.fill(9, 14, 6, 1, PAL.Y);
    l.fill(6, 14, 3, 1, PAL.k);
    l.fill(15, 14, 3, 1, PAL.k);
    l.fill(7, 3, 2, 8, lighten(PAL.y, 0.65));
    l.fill(15, 3, 2, 9, PAL.Y);
    l.fill(6, 2, 12, 1, lighten(PAL.y, 0.5));
    l.fill(11, 15, 2, 3, PAL.Y);
    slab(l, 8, 18, 8, 2, PAL.y);
    slab(l, 6, 20, 12, 3, '#8a5a3c');
  },
  scales: (l) => {
    l.fill(11, 3, 2, 17, PAL.y);
    l.fill(11, 3, 1, 17, lighten(PAL.y, 0.5));
    ell(l, 12, 3, 2, 2, PAL.y);
    l.fill(3, 6, 18, 2, PAL.y);
    l.fill(3, 7, 18, 1, PAL.Y);
    for (const x of [5, 18]) {
      for (let j = 0; j < 6; j++) {
        l.fill(x - Math.floor(j / 2), 8 + j, 1, 1, STEEL);
        l.fill(x + Math.floor(j / 2), 8 + j, 1, 1, STEEL);
      }
      trap(l, 14, 4, x - 4, x + 5, x - 2, x + 3, PAL.y);
      l.fill(x - 4, 14, 9, 1, lighten(PAL.y, 0.5));
    }
    slab(l, 7, 20, 10, 3, PAL.y);
  },
  plug: (l) => {
    for (const x of [7, 15]) slab(l, x, 1, 2, 7, PAL.y);
    rr(l, 4, 8, 16, 9, STEEL, [1]);
    l.fill(5, 9, 14, 1, lighten(STEEL, 0.5));
    trap(l, 16, 4, 5, 19, 9, 15, STEEL);
    l.fill(16, 10, 3, 6, PAL.G);
    l.fill(11, 20, 3, 3, PAL.G);
    l.fill(8, 12, 5, 2, PAL.e);
  },
  cap: (l) => {
    trap(l, 11, 7, 6, 18, 7, 17, PAL.P);
    l.fill(6, 11, 12, 2, darken(PAL.P, 0.3));
    for (let j = 0; j < 5; j++) l.fill(12 - 2 - j * 2, 3 + j, 4 + j * 4, 1, PAL.p);
    for (let j = 0; j < 5; j++) l.fill(2 + j * 2, 8 + j, 20 - j * 4, 1, PAL.p);
    l.fill(9, 4, 5, 1, lighten(PAL.p, 0.5));
    l.fill(12, 7, 8, 1, PAL.Y);
    l.fill(20, 8, 1, 8, PAL.y);
    l.fill(19, 16, 3, 5, PAL.y);
    l.fill(19, 16, 3, 1, PAL.Y);
  },
  burst: (l) => {
    trap(l, 1, 10, 11, 13, 8, 16, PAL.r);
    trap(l, 13, 10, 8, 16, 11, 13, PAL.r);
    for (let j = -4; j <= 4; j++) l.fill(1 + Math.abs(j) * 2, 12 + j, 22 - Math.abs(j) * 4, 1, PAL.r);
    for (const [x, y] of [[4, 4], [17, 4], [4, 17], [17, 17]] as const) l.fill(x, y, 3, 3, PAL.o);
    ell(l, 12, 12, 6, 6, PAL.o);
    ell(l, 12, 12, 4, 4, PAL.y);
    ell(l, 11, 11, 1, 1, W);
  },
  robot: (l) => {
    l.fill(11, 3, 2, 4, STEEL);
    rr(l, 10, 1, 4, 3, PAL.r, [0]);
    rr(l, 1, 10, 3, 6, PAL.G, [1]);
    rr(l, 20, 10, 3, 6, PAL.G, [1]);
    rr(l, 4, 6, 16, 14, '#dfe5fd', [2, 1]);
    l.fill(6, 7, 11, 1, W);
    l.fill(18, 9, 1, 8, STEEL);
    rr(l, 6, 9, 12, 7, '#0b0f2a', [1]);
    for (const x of [8, 13]) {
      l.fill(x, 11, 3, 3, PAL.c);
      l.fill(x, 11, 1, 1, W);
    }
    l.fill(9, 18, 6, 1, PAL.G);
    rr(l, 8, 20, 8, 3, STEEL, [0]);
  },
  bubble: (l) => {
    rr(l, 1, 3, 22, 14, PAL.w, [2, 1]);
    l.fill(3, 16, 18, 1, '#c3c8ea');
    trap(l, 17, 5, 5, 12, 5, 7, PAL.w);
    for (const x of [6, 11, 16]) rr(l, x, 9, 3, 3, PAL.P, [0]);
  },
  scan: (l) => {
    for (let i = 0; i < 8; i++) {
      l.fill(14 + i, 14 + i, 3, 3, i < 2 ? STEEL : '#b9773f');
      l.fill(15 + i, 14 + i, 1, 1, i < 2 ? W : '#e0a565');
    }
    ell(l, 9, 9, 8, 8, STEEL);
    ell(l, 9, 9, 6, 6, PAL.b);
    ell(l, 10, 11, 4, 3, '#2f9fe0');
    l.fill(5, 6, 3, 2, W);
    l.fill(5, 8, 1, 2, W);
    l.fill(4, 2, 7, 1, W);
  },
  target: (l) => {
    ell(l, 12, 12, 10, 10, PAL.r);
    ell(l, 12, 12, 7, 7, PAL.w);
    ell(l, 12, 12, 5, 5, PAL.r);
    ell(l, 12, 12, 2, 2, PAL.w);
    l.fill(8, 3, 6, 1, lighten(PAL.r, 0.5));
  },
  rewind: (l) => {
    for (const x of [1, 12]) {
      for (let j = 0; j < 14; j++) {
        const k = Math.min(j, 13 - j);
        const c = j < 7 ? PAL.y : darken(PAL.y, 0.16);
        l.fill(x + Math.max(0, 8 - Math.round(k * 1.35)), 5 + j, Math.min(9, Math.round(k * 1.35) + 1), 1, c);
      }
      l.fill(x + 7, 6, 1, 11, lighten(PAL.y, 0.6));
    }
  },
  gear: (l) => {
    l.fill(10, 1, 4, 22, STEEL);
    l.fill(1, 10, 22, 4, STEEL);
    for (const [x, y] of [[4, 4], [16, 4], [4, 16], [16, 16]] as const) rr(l, x, y, 4, 4, STEEL, [0]);
    ell(l, 12, 12, 8, 8, STEEL);
    l.fill(8, 5, 7, 1, lighten(STEEL, 0.6));
    l.fill(10, 1, 4, 1, lighten(STEEL, 0.6));
    l.fill(8, 18, 8, 2, PAL.G);
    l.fill(10, 22, 4, 1, PAL.G);
    ell(l, 12, 12, 4, 4, PAL.k);
    ell(l, 12, 12, 2, 2, PAL.d);
  },
  mask: (l) => {
    rr(l, 1, 4, 22, 10, PAL.p, [1]);
    trap(l, 13, 8, 2, 22, 8, 16, PAL.p);
    l.fill(3, 5, 17, 1, lighten(PAL.p, 0.5));
    trap(l, 14, 7, 17, 22, 14, 16, PAL.P);
    for (const x of [5, 14]) {
      rr(l, x, 8, 5, 4, PAL.k, [1]);
      l.fill(x + 1, 9, 1, 1, W);
    }
    l.fill(9, 16, 6, 1, PAL.k);
    l.fill(8, 15, 1, 1, PAL.k);
    l.fill(15, 15, 1, 1, PAL.k);
  },
  book: (l) => {
    rr(l, 3, 2, 18, 19, PAL.B, [1]);
    l.fill(3, 3, 3, 17, darken(PAL.B, 0.35));
    l.fill(7, 3, 13, 1, lighten(PAL.B, 0.4));
    l.fill(5, 18, 15, 3, PAL.w);
    l.fill(5, 19, 15, 1, '#c3c8ea');
    l.fill(9, 7, 9, 2, PAL.y);
    l.fill(9, 11, 7, 1, lighten(PAL.B, 0.6));
    l.fill(9, 13, 5, 1, lighten(PAL.B, 0.6));
  },
  flask: (l) => {
    l.fill(9, 2, 6, 8, '#d5ddff');
    rr(l, 8, 1, 8, 2, STEEL, [0]);
    trap(l, 9, 11, 9, 15, 2, 22, '#d5ddff');
    rr(l, 2, 19, 20, 3, '#d5ddff', [0, 0]);
    trap(l, 14, 7, 7, 17, 3, 21, PAL.c);
    l.fill(6, 14, 12, 1, lighten(PAL.c, 0.6));
    trap(l, 18, 3, 4, 20, 3, 21, '#2fb8a8');
    l.fill(9, 16, 2, 2, W);
    l.fill(14, 18, 1, 1, W);
    l.fill(10, 4, 1, 6, W);
  },
  chip: (l) => {
    for (let i = 0; i < 4; i++) {
      const p = 5 + i * 4;
      for (const [x, y, w, h] of [[p, 1, 2, 22], [1, p, 22, 2]] as const) l.fill(x, y, w, h, PAL.y);
    }
    rr(l, 4, 4, 16, 16, PAL.E, [1]);
    l.fill(5, 4, 14, 1, PAL.e);
    rr(l, 8, 8, 8, 8, '#0f3a2a', [0]);
    rr(l, 9, 9, 6, 6, PAL.c, [0]);
    l.fill(9, 9, 3, 1, W);
  },
  camera: (l) => {
    rr(l, 7, 4, 8, 4, PAL.G, [1]);
    rr(l, 1, 7, 22, 14, STEEL, [1]);
    l.fill(2, 7, 20, 1, lighten(STEEL, 0.6));
    l.fill(1, 18, 22, 2, PAL.G);
    ell(l, 12, 14, 6, 5, PAL.k);
    ell(l, 12, 14, 4, 3, PAL.b);
    l.fill(10, 12, 2, 2, W);
    l.fill(19, 9, 2, 2, PAL.r);
  },
};

/** 24×24 hand-drawn icon, or null when the doubled v3 grid is used. */
export function iconHd(name: IconId): PixelBuffer | null {
  const paint = HD[name];
  if (!paint) return null;
  const layer = createFrameBuffer(24, 24);
  paint(layer);
  const out = createFrameBuffer(24, 24);
  inked(out, layer, PAL.k);
  return out;
}
