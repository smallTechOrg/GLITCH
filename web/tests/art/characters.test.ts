// Characters: every id renders at contract size (double resolution), the cast keeps its looks, frames differ
// where they should, output is deterministic.
import { ART_DENSITY, CHAR_H, CHAR_W, NOVA_H, type CharFrame, type FrameBuffer } from '@/contracts/art';
import { HERO_IDS, NPC_IDS, type CharacterId } from '@/contracts/ids';
import { CHAR_PAL, NOVA_THINK_COLORS, drawCharacter, thinkTick } from '@/art/characters';
import { spriteBuffer } from '@/art/Sprite';
import { NPCS, characterLook } from '@/content/heroes';
import { PAL } from '@/pixel/palette';

const W = CHAR_W * ART_DENSITY;
const H = CHAR_H * ART_DENSITY;
const NH = NOVA_H * ART_DENSITY;
const has = (fb: FrameBuffer, c: string): number => {
  let n = 0;
  for (let y = 0; y < fb.h; y++) for (let x = 0; x < fb.w; x++) if (fb.get(x, y) === c) n++;
  return n;
};

const ALL: readonly CharacterId[] = [...HERO_IDS, ...NPC_IDS];
const PEOPLE = ALL.filter((id) => id !== 'n');

const opaque = (fb: FrameBuffer): number => {
  let n = 0;
  for (let i = 3; i < fb.data.length; i += 4) if ((fb.data[i] ?? 0) > 0) n++;
  return n;
};
/** FNV-1a over RGBA bytes — a compact deterministic fingerprint for snapshots. */
const hash = (fb: FrameBuffer): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < fb.data.length; i++) h = Math.imul(h ^ (fb.data[i] ?? 0), 0x01000193) >>> 0;
  return `${fb.w}x${fb.h}:${h.toString(16).padStart(8, '0')}`;
};
const same = (a: FrameBuffer, b: FrameBuffer): boolean => hash(a) === hash(b);

describe('drawCharacter — sizes and coverage', () => {
  it.each(PEOPLE)('%s renders a non-empty 48×64 framebuffer for every frame', (id) => {
    for (const f of ['idle', 'blink', 'talk', 'think'] as CharFrame[]) {
      const fb = drawCharacter(id, f);
      expect([fb.w, fb.h]).toEqual([W, H]);
      expect(opaque(fb)).toBeGreaterThan(200);
    }
  });

  it('NOVA renders a non-empty 48×56 framebuffer for every frame and tick', () => {
    for (const f of ['idle', 'blink', 'talk', 'think'] as CharFrame[]) {
      for (const t of [0, 1, 2]) {
        const fb = drawCharacter('n', f, t);
        expect([fb.w, fb.h]).toEqual([W, NH]);
        expect(opaque(fb)).toBeGreaterThan(150);
      }
    }
  });

  it('defaults to the idle frame', () => {
    for (const id of ALL) expect(same(drawCharacter(id), drawCharacter(id, 'idle', 0))).toBe(true);
  });

  it('head crop and outlined variants (Sprite) are non-empty', () => {
    for (const id of ALL) {
      const head = spriteBuffer(id, 'idle', 0, false, 'head');
      expect([head.w, head.h]).toEqual([28, 28]);
      expect(opaque(head)).toBeGreaterThan(50);
      const o = spriteBuffer(id, 'idle', 0, true, 'full');
      expect(o.w).toBe(W + 2);
      expect(o.get(0, 0)).toBe('');
    }
  });
});

describe('drawCharacter — the cast keeps its looks', () => {
  it('uses each person\'s own skin, top, trousers and hair colours', () => {
    for (const id of PEOPLE) {
      const fb = drawCharacter(id);
      const look = characterLook(id)!;
      for (const c of [look.skin, look.top, look.bot, look.hair]) expect([id, c, has(fb, c) > 8]).toEqual([id, c, true]);
    }
  });

  it('draws dark eyes with a catch-light, and every sprite has an ink outline', () => {
    const fb = drawCharacter('k');
    expect(fb.get(18, 15)).toBe(CHAR_PAL.white);
    expect(fb.get(19, 16)).toBe(PAL.k);
    for (const id of ALL) expect(has(drawCharacter(id), PAL.k)).toBeGreaterThan(100);
  });

  it('draws each hero accessory', () => {
    expect(has(drawCharacter('scout'), PAL.c)).toBeGreaterThan(20); // goggle lenses
    expect(has(drawCharacter('chrono'), CHAR_PAL.cape)).toBeGreaterThan(20);
    expect(has(drawCharacter('guard'), CHAR_PAL.shieldFace)).toBeGreaterThan(40);
    expect(drawCharacter('oracle').get(38, 39)).toBe(CHAR_PAL.white); // orb glint
  });
});

describe('drawCharacter — frames', () => {
  it('blink closes the eyes to a lash line', () => {
    const fb = drawCharacter('k', 'blink');
    expect(fb.get(19, 16)).toBe(NPCS.k.look!.skin);
    expect(fb.get(19, 19)).toBe(PAL.k);
  });

  it('SCOUT blink shutters the goggle lenses', () => {
    expect(has(drawCharacter('scout', 'blink'), PAL.c)).toBe(0);
  });

  it('talk opens the mouth', () => {
    for (const id of PEOPLE) {
      const fb = drawCharacter(id, 'talk');
      expect(has(fb, CHAR_PAL.mouth)).toBeGreaterThan(has(drawCharacter(id), CHAR_PAL.mouth));
    }
  });

  it('idle, blink and talk all differ for every character', () => {
    for (const id of ALL) {
      const [i, b, t] = (['idle', 'blink', 'talk'] as CharFrame[]).map((f) => drawCharacter(id, f));
      expect(same(i!, b!)).toBe(false);
      expect(same(i!, t!)).toBe(false);
      expect(same(b!, t!)).toBe(false);
    }
  });

  it("'think' on a person is their idle frame", () => {
    for (const id of PEOPLE) expect(same(drawCharacter(id, 'think', 1), drawCharacter(id))).toBe(true);
  });

  it('tick is ignored outside NOVA think', () => {
    for (const id of ALL) expect(same(drawCharacter(id, 'idle', 2), drawCharacter(id, 'idle', 0))).toBe(true);
  });
});

describe('NOVA', () => {
  it('idle: red antenna light, teal eyes with white glints in a dark visor', () => {
    const fb = drawCharacter('n');
    expect(fb.get(25, 5)).toBe(PAL.r);
    expect(fb.get(17, 24)).toBe(PAL.c);
    expect(fb.get(17, 22)).toBe(CHAR_PAL.white);
    expect(fb.get(27, 22)).toBe(CHAR_PAL.white);
    expect(fb.get(14, 24)).toBe(CHAR_PAL.novaVisor);
  });

  it('think cycles the antenna light through 3 colours and scans the eyes', () => {
    const frames = [0, 1, 2].map((t) => drawCharacter('n', 'think', t));
    expect(frames.map((f) => f.get(25, 5))).toEqual([...NOVA_THINK_COLORS]);
    expect(new Set(NOVA_THINK_COLORS).size).toBe(3);
    expect(frames.map((f, t) => f.get(17 + (t - 1) * 2, 22))).toEqual([CHAR_PAL.white, CHAR_PAL.white, CHAR_PAL.white]);
    expect(new Set(frames.map(hash)).size).toBe(3);
  });

  it('think ticks wrap modulo 3 (including negatives and fractions)', () => {
    expect(thinkTick(3)).toBe(0);
    expect(thinkTick(-1)).toBe(2);
    expect(thinkTick(4.7)).toBe(1);
    expect(thinkTick(Number.NaN)).toBe(0);
    expect(same(drawCharacter('n', 'think', 5), drawCharacter('n', 'think', 2))).toBe(true);
  });

  it('blink flattens the eyes; talk lights the voice light', () => {
    const b = drawCharacter('n', 'blink');
    expect(b.get(17, 23)).toBe(CHAR_PAL.novaVisor);
    expect(b.get(17, 26)).toBe(PAL.c);
    expect(drawCharacter('n', 'talk').get(23, 29)).toBe(PAL.c);
    expect(drawCharacter('n').get(23, 29)).toBe(CHAR_PAL.novaVisor);
  });
});

describe('determinism', () => {
  it('renders identical bytes on repeated calls', () => {
    for (const id of ALL) expect(hash(drawCharacter(id, 'talk', 1))).toBe(hash(drawCharacter(id, 'talk', 1)));
  });

  it('matches the recorded fingerprints', () => {
    const out: Record<string, string> = {};
    for (const id of ALL) {
      for (const f of ['idle', 'blink', 'talk'] as CharFrame[]) out[`${id}:${f}`] = hash(drawCharacter(id, f));
    }
    for (const t of [0, 1, 2]) out[`n:think:${t}`] = hash(drawCharacter('n', 'think', t));
    expect(out).toMatchSnapshot();
  });
});
