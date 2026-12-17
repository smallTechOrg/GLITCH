// Scenes: every id renders at 192×80 layout units (double-resolution pixels) and other sizes, ambient frames differ where the spec says, deterministic output.
import { ART_DENSITY, SCENE_H, SCENE_IDS, SCENE_W, type FrameBuffer, type SceneId } from '@/contracts/art';
import { SC, drawScene } from '@/art/scenes';
import { AMBIENT_PAL, AMBIENT_SCENES, ambientFrame, nodeLit, windowLit } from '@/art/ambient';
import { sceneBuffer } from '@/art/Scene';
import { PAL } from '@/pixel/palette';

const opaque = (fb: FrameBuffer): number => {
  let n = 0;
  for (let i = 3; i < fb.data.length; i += 4) if ((fb.data[i] ?? 0) > 0) n++;
  return n;
};
const count = (fb: FrameBuffer, c: string): number => {
  let n = 0;
  for (let y = 0; y < fb.h; y++) for (let x = 0; x < fb.w; x++) if (fb.get(x, y) === c) n++;
  return n;
};
const hash = (fb: FrameBuffer): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < fb.data.length; i++) h = Math.imul(h ^ (fb.data[i] ?? 0), 0x01000193) >>> 0;
  return `${fb.w}x${fb.h}:${h.toString(16).padStart(8, '0')}`;
};

describe('drawScene — sizes and coverage', () => {
  it('has a painter for every SceneId', () => {
    expect(Object.keys(SC).sort()).toEqual([...SCENE_IDS].sort());
  });

  it.each(SCENE_IDS)('%s renders a mostly-opaque 384×160 framebuffer on both frames', (id) => {
    for (const f of [0, 1] as const) {
      const fb = drawScene(id, undefined, undefined, f);
      expect([fb.w, fb.h]).toEqual([SCENE_W * ART_DENSITY, SCENE_H * ART_DENSITY]);
      expect(opaque(fb)).toBeGreaterThan(SCENE_W * SCENE_H * 0.9);
      expect(fb.get(0, 0)).not.toBe('');
    }
  });

  it('renders at other sizes without throwing (compositions clip like v3 canvas)', () => {
    for (const id of SCENE_IDS) {
      for (const [w, h] of [[64, 20], [320, 120], [400, 48], [1, 1]] as const) {
        const fb = drawScene(id, w, h);
        expect([fb.w, fb.h]).toEqual([w * ART_DENSITY, h * ART_DENSITY]);
        expect(opaque(fb)).toBeGreaterThan(0);
      }
    }
  });

  it('rejects invalid sizes and unknown ids', () => {
    expect(() => drawScene('lab', 0, 80)).toThrow();
    expect(() => drawScene('nope' as SceneId)).toThrow(/unknown scene/);
  });

  it('works through the Scene filters (locked greyscale stays opaque)', () => {
    const fb = sceneBuffer('city', SCENE_W, SCENE_H, 0, 'locked');
    const c = fb.get(1, 1);
    expect(c.slice(1, 3)).toBe(c.slice(3, 5));
    expect(c.slice(3, 5)).toBe(c.slice(5, 7));
  });
});

describe('what each scene shows (frame 0)', () => {
  it('lab: training network on the big screen', () => {
    expect(count(drawScene('lab'), PAL.e)).toBeGreaterThan(300);
  });
  it('forge: a fire with a bright core', () => {
    const fb = drawScene('forge');
    expect(count(fb, PAL.y)).toBeGreaterThan(40);
    expect(count(fb, '#140806')).toBeGreaterThan(400); // hearth opening
  });
  it('city: lit HIRE sign', () => {
    expect(count(drawScene('city'), AMBIENT_PAL.hireBorder)).toBeGreaterThan(100);
  });
  it('news: lamp, clippings and red pins', () => {
    const fb = drawScene('news');
    expect(count(fb, AMBIENT_PAL.lampWarm)).toBeGreaterThan(10);
    expect(count(fb, '#fbf7e6')).toBeGreaterThan(500);
    expect(count(fb, PAL.r)).toBeGreaterThan(20);
  });
  it('title: colour-split glitch lines that leave the sky behind the logo clear', () => {
    const fb = drawScene('title', 320, 80);
    expect(count(fb, PAL.m) + count(fb, PAL.c)).toBeGreaterThan(100);
    for (let y = 0; y < 60; y++) for (let x = 250; x < 390; x++) expect([PAL.m, PAL.c]).not.toContain(fb.get(x, y));
  });
});

describe('ambient frames', () => {
  it('frame 1 differs from frame 0 exactly for the ambient scenes; meadow is static', () => {
    for (const id of SCENE_IDS) {
      const differs = hash(drawScene(id, SCENE_W, SCENE_H, 0)) !== hash(drawScene(id, SCENE_W, SCENE_H, 1));
      expect([id, differs]).toEqual([id, AMBIENT_SCENES.includes(id)]);
    }
  });

  it('lab network activity moves (some nodes change, some stay)', () => {
    let flipped = 0;
    for (let l = 0; l < 4; l++) for (let n = 0; n < 5; n++) if (nodeLit(l, n, 0) !== nodeLit(l, n, 1)) flipped++;
    expect(flipped).toBeGreaterThan(2);
    expect(flipped).toBeLessThan(18);
  });

  it('forge fire flickers', () => {
    expect(count(drawScene('forge', SCENE_W, SCENE_H, 1), PAL.y)).not.toBe(count(drawScene('forge'), PAL.y));
  });

  it('city windows twinkle and the HIRE sign flickers', () => {
    let flipped = 0;
    for (let i = 0; i < 16; i++) for (let j = 0; j < 9; j++) for (let k = 0; k < 4; k++) if (windowLit(i, j, k, 0.4, 0) !== windowLit(i, j, k, 0.4, 1)) flipped++;
    expect(flipped).toBeGreaterThan(5);
    const b = drawScene('city', SCENE_W, SCENE_H, 1);
    expect(count(b, AMBIENT_PAL.hireBorder)).toBe(0);
    expect(count(b, AMBIENT_PAL.hireBorderDim)).toBeGreaterThan(100);
  });

  it('news lamp glow pulses', () => {
    expect(count(drawScene('news', SCENE_W, SCENE_H, 1), AMBIENT_PAL.lampHot)).toBeGreaterThan(10);
  });

  it('ambientFrame alternates 0/1 and is pinned to 0 under reduced motion', () => {
    expect([0, 1, 2, 3, 7].map((t) => ambientFrame(t, false))).toEqual([0, 1, 0, 1, 1]);
    expect([0, 1, 2, 3, 7].map((t) => ambientFrame(t, true))).toEqual([0, 0, 0, 0, 0]);
    expect(ambientFrame(Number.NaN, false)).toBe(0);
    for (const id of SCENE_IDS) {
      expect(hash(drawScene(id, SCENE_W, SCENE_H, ambientFrame(1, true)))).toBe(hash(drawScene(id)));
    }
  });
});

describe('determinism', () => {
  it('renders identical bytes on repeated calls', () => {
    for (const id of SCENE_IDS) expect(hash(drawScene(id, SCENE_W, SCENE_H, 1))).toBe(hash(drawScene(id, SCENE_W, SCENE_H, 1)));
  });

  it('matches the recorded fingerprints', () => {
    const out: Record<string, string> = {};
    for (const id of SCENE_IDS) for (const f of [0, 1] as const) out[`${id}:${f}`] = hash(drawScene(id, SCENE_W, SCENE_H, f));
    expect(out).toMatchSnapshot();
  });
});
