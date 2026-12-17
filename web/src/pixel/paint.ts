// Painting helpers for the double-resolution art: stepped gradients, soft light, rounded
// shapes, and the two passes that turn flat pixel art into shaded pixel art. Everything stays
// on the pixel grid and is deterministic.
import type { FrameBuffer } from '../contracts/art';
import { PixelBuffer, blit, createFrameBuffer, parseColor } from './framebuffer';

const hex = (n: number): string => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');

/** Blend two opaque colours: t = 0 → a, 1 → b. */
export function mix(a: string, b: string, t: number): string {
  const p = parseColor(a);
  const q = parseColor(b);
  if (!p || !q) return a;
  return `#${hex(p.r + (q.r - p.r) * t)}${hex(p.g + (q.g - p.g) * t)}${hex(p.b + (q.b - p.b) * t)}`;
}
/** Light tints lean cool-white and shades lean indigo, so shading stays in the GLITCH palette. */
export const lighten = (c: string, t: number): string => mix(c, '#fff8ff', t);
export const darken = (c: string, t: number): string => mix(c, '#100a2e', t);

/** Vertical gradient in clean bands of `step` px through the colour stops. */
export function vgrad(fb: PixelBuffer, x: number, y: number, w: number, h: number, stops: readonly string[], step = 4): void {
  const n = stops.length - 1;
  for (let j = 0; j < h; j += step) {
    const t = h <= step ? 0 : Math.min(1, j / (h - step));
    const i = Math.min(Math.max(0, n - 1), Math.floor(t * n));
    const c = n <= 0 ? (stops[0] as string) : mix(stops[i] as string, stops[i + 1] as string, t * n - i);
    fb.fill(x, y + j, w, Math.min(step, h - j), c);
  }
}

/** Filled ellipse. */
export function ell(fb: PixelBuffer, cx: number, cy: number, rx: number, ry: number, c: string): void {
  for (let y = -ry; y <= ry; y++) {
    const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / ((ry + 0.35) * (ry + 0.35)))) + 0.3);
    fb.fill(cx - w, cy + y, w * 2 + 1, 1, c);
  }
}

/** Soft light in `steps` even rings, strongest in the middle. `alpha` is the total at the centre. */
export function glow(fb: PixelBuffer, cx: number, cy: number, rx: number, ry: number, c: string, alpha: number, steps = 5): void {
  const p = parseColor(c);
  if (!p) return;
  for (let y = Math.max(0, cy - ry); y <= Math.min(fb.h - 1, cy + ry); y++) {
    for (let x = Math.max(0, cx - rx); x <= Math.min(fb.w - 1, cx + rx); x++) {
      const d = Math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2);
      if (d < 1) fb.blend(x, y, { ...p, a: (Math.ceil((1 - d) * steps) / steps) * alpha });
    }
  }
}

/** Rectangle with stepped pixel corners; `cut[i]` is the inset of the i-th row from each end. */
export function rr(fb: PixelBuffer, x: number, y: number, w: number, h: number, c: string, cut: readonly number[] = [1]): void {
  for (let j = 0; j < h; j++) {
    const k = cut[Math.min(j, h - 1 - j)] ?? 0;
    fb.fill(x + k, y + j, w - 2 * k, 1, c);
  }
}

/** A lit block: base colour, light top edge, dark bottom edge and right side. */
export function slab(fb: PixelBuffer, x: number, y: number, w: number, h: number, c: string, edge = 1): void {
  fb.fill(x, y, w, h, c);
  fb.fill(x + w - edge, y, edge, h, darken(c, 0.25));
  fb.fill(x, y + h - edge, w, edge, darken(c, 0.4));
  fb.fill(x, y, w, edge, lighten(c, 0.22));
}

/** Trapezoid between (x0..x1 at the top row) and (x2..x3 at the bottom row). */
export function trap(fb: PixelBuffer, y: number, h: number, x0: number, x1: number, x2: number, x3: number, c: string): void {
  for (let j = 0; j < h; j++) {
    const t = h <= 1 ? 0 : j / (h - 1);
    const a = Math.round(x0 + (x2 - x0) * t);
    const b = Math.round(x1 + (x3 - x1) * t);
    fb.fill(a, y + j, b - a, 1, c);
  }
}

/** Composite a finished layer onto `dst` with a 1 px ink outline around its silhouette. */
export function inked(dst: PixelBuffer, layer: PixelBuffer, ink: string): void {
  const c = parseColor(ink);
  if (!c) return;
  const on = (x: number, y: number): boolean => layer.alpha(x, y) > 0;
  for (let y = 0; y < dst.h; y++) {
    for (let x = 0; x < dst.w; x++) {
      if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) dst.blend(x, y, c);
    }
  }
  blit(dst, layer);
}

/** Double the resolution, rounding diagonal steps (EPX) instead of just enlarging the squares. */
export function smooth2x(src: FrameBuffer): PixelBuffer {
  const out = createFrameBuffer(src.w * 2, src.h * 2);
  const put = (x: number, y: number, c: string): void => {
    if (c) out.fill(x, y, 1, 1, c);
  };
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      const p = src.get(x, y);
      const a = src.get(x, y - 1);
      const b = src.get(x + 1, y);
      const c = src.get(x - 1, y);
      const d = src.get(x, y + 1);
      put(x * 2, y * 2, c === a && c !== d && a !== b ? a : p);
      put(x * 2 + 1, y * 2, a === b && a !== c && b !== d ? b : p);
      put(x * 2, y * 2 + 1, d === c && d !== b && c !== a ? c : p);
      put(x * 2 + 1, y * 2 + 1, b === d && b !== a && d !== c ? d : p);
    }
  }
  return out;
}

/** Light from above: colour just under an ink edge is lit, colour just above one is shaded. */
export function relight(src: PixelBuffer, ink: string): PixelBuffer {
  const out = src.clone();
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      const c = src.get(x, y);
      if (!c || c === ink) continue;
      if (src.get(x, y - 1) === ink) out.fill(x, y, 1, 1, lighten(c, 0.35));
      else if (src.get(x, y + 1) === ink) out.fill(x, y, 1, 1, darken(c, 0.28));
      else if (src.get(x, y + 2) === ink) out.fill(x, y, 1, 1, darken(c, 0.14));
    }
  }
  return out;
}
