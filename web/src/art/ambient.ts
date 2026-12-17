// Ambient scene frames (spec/ui.md → Pixel art: "2-frame ambient overlay at 4 fps").
// Each helper paints the frame-dependent part of one scene; frame 1 is the variation:
//   lab   — network nodes and server LEDs blink, the training bar creeps
//   forge — fire flickers, embers move
//   city  — windows twinkle, HIRE sign flickers
//   news  — desk-lamp glow pulses
//   title — glitch lines shift, windows twinkle
//   meadow— static (both frames identical)
// Reduced motion: <Scene> never advances past frame 0 (useFrameCycle); `ambientFrame`
// mirrors that rule for non-hook callers.
import type { SceneId } from '../contracts/art';
import type { PixelBuffer } from '../pixel/framebuffer';
import { PAL } from '../pixel/palette';
import { darken, glow, lighten, rr, trap } from '../pixel/paint';
import { rnd, txt } from '../pixel/primitives';

export type AmbientFrame = 0 | 1;

/** Scenes whose frame 1 differs from frame 0. */
export const AMBIENT_SCENES: readonly SceneId[] = ['lab', 'forge', 'city', 'news', 'title'];

/** Colours of the lights that change between frames. */
export const AMBIENT_PAL = {
  hireBorder: '#ff2e9a',
  hireBorderDim: '#8a2360',
  hireText: '#ffc4e2',
  hireTextDim: '#b0588c',
  fireCore: '#fff2a8',
  lampHot: '#fff6cf',
  lampWarm: '#ffdf7a',
} as const;

/** Frame index for a running tick; always 0 (static) under reduced motion. */
export function ambientFrame(tick: number, reducedMotion: boolean): AmbientFrame {
  if (reducedMotion || !Number.isFinite(tick)) return 0;
  return (Math.abs(Math.floor(tick)) % 2) as AmbientFrame;
}

/** Neural-network node (layer l, index n) firing? Frame 1 moves the activity on. */
export function nodeLit(l: number, n: number, frame: AmbientFrame): boolean {
  return rnd(l * 4.3 + n * 7.9 + (frame === 0 ? 2 : 5.6)) > 0.42;
}

/** Server-rack LED colour. Frame 1 re-rolls about a third of the LEDs. */
export function labLed(x: number, i: number, j: number, frame: AmbientFrame): string {
  const base = rnd(x + i * 7 + j) > 0.4 ? PAL.e : rnd(i + j * 3) > 0.6 ? PAL.y : PAL.b;
  if (frame === 0 || rnd(x * 0.37 + i * 3.1 + j * 5.3) <= 0.66) return base;
  return base === PAL.e ? '#17384b' : PAL.e;
}

/** City window lit? Frame 1 flips a few, so the skyline twinkles. */
export function windowLit(b: number, row: number, col: number, chance: number, frame: AmbientFrame): boolean {
  const on = rnd(b * 13 + row * 5.3 + col * 2.7) < chance;
  return frame === 1 && rnd(b * 7.7 + row * 3.3 + col * 11.1 + 0.5) > 0.95 ? !on : on;
}

/** Hearth fire: nested flame tongues standing on the ground line `g`. */
export function drawFire(fb: PixelBuffer, cx: number, g: number, frame: AmbientFrame): void {
  const layers: ReadonlyArray<readonly [number, number, string]> = [
    [38, 56, '#d8401c'], [33, 47, '#ff7a1a'], [27, 37, PAL.o], [20, 27, PAL.y], [12, 16 + frame * 3, AMBIENT_PAL.fireCore],
  ];
  const phase = frame * 2.1;
  layers.forEach(([half, tall, c], k) => {
    for (let x = -half; x <= half; x++) {
      const t = x / half;
      const body = Math.sqrt(Math.max(0, 1 - t * t));
      const lick = 0.72 + 0.2 * Math.sin(x * 0.42 + k * 1.3 + phase) + 0.12 * Math.sin(x * 0.9 - k + phase * 1.7);
      const y = Math.round(tall * body * lick);
      fb.fill(cx + x, g - 2 - y, 1, y, c);
    }
  });
}

/** HIRE neon sign, centred on `cx`. Frame 1 = flickered (dimmed) tube and letters. */
export function hireSign(fb: PixelBuffer, cx: number, y: number, frame: AmbientFrame): void {
  const tube = frame === 0 ? AMBIENT_PAL.hireBorder : AMBIENT_PAL.hireBorderDim;
  glow(fb, cx, y + 15, 66, 40, AMBIENT_PAL.hireBorder, frame === 0 ? 0.4 : 0.18, 6);
  rr(fb, cx - 36, y, 72, 30, '#0d0726', [2, 1]);
  rr(fb, cx - 34, y + 2, 68, 26, tube, [2, 1]);
  rr(fb, cx - 32, y + 4, 64, 22, '#1d0836', [2, 1]);
  // double-size letters with a bright core
  const ch = frame === 0 ? AMBIENT_PAL.hireText : AMBIENT_PAL.hireTextDim;
  const mask = new Set<string>();
  txt({ fill: (x: number, yy: number) => mask.add(`${x},${yy}`) } as unknown as PixelBuffer, 0, 0, 'HIRE', ch);
  for (const m of mask) {
    const [mx, my] = m.split(',').map(Number) as [number, number];
    fb.fill(cx - 22 + mx * 3, y + 8 + my * 3, 3, 3, ch);
  }
}

/** Desk lamp standing on the desk top `dy`. Frame 1 warms the bulb and widens its pool. */
export function newsLamp(fb: PixelBuffer, x: number, dy: number, frame: AmbientFrame): void {
  const bulb = frame === 0 ? AMBIENT_PAL.lampWarm : AMBIENT_PAL.lampHot;
  trap(fb, dy - 20, 20, x - 8, x + 10, x - 24, x + 26, frame === 0 ? 'rgba(255,223,122,0.20)' : 'rgba(255,236,160,0.28)');
  glow(fb, x + 1, dy - 20, 28, 20, PAL.y, frame === 0 ? 0.3 : 0.42, 5);
  rr(fb, x - 8, dy - 3, 18, 3, darken(PAL.e, 0.55), [2, 0]);
  fb.fill(x, dy - 24, 2, 21, '#c9a24a');
  trap(fb, dy - 31, 10, x - 5, x + 7, x - 12, x + 14, '#2f9a66');
  trap(fb, dy - 31, 10, x - 5, x - 2, x - 12, x - 7, lighten('#2f9a66', 0.35));
  fb.fill(x - 9, dy - 21, 20, 2, bulb);
}

/** Title glitch tears: thin colour-split lines. Frame 1 = each jumps a few px sideways. */
export function drawGlitch(fb: PixelBuffer, w: number, g: number, frame: AmbientFrame): void {
  for (let i = 0; i < Math.round(w / 34); i++) {
    const y = 8 + Math.floor(rnd(i * 4.1) * (g - 20));
    const shift = frame === 0 ? 0 : (rnd(i * 5.3 + 1) > 0.5 ? 1 : -1) * (2 + Math.floor(rnd(i * 9.7) * 8));
    const x = Math.floor(rnd(i * 2.2) * w) + shift;
    const len = 10 + Math.floor(rnd(i) * 26);
    if (y < g * 0.5 && x + len > w * 0.36 && x < w * 0.64) continue; // clear sky behind the GLITCH logo
    fb.fill(x, y, len, 1, PAL.m);
    fb.fill(x + 4, y + 1, len, 1, PAL.c);
  }
}
