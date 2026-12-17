// <Sprite id scale frame? animate?: 'bob'|'talk'|'none' outlined? /> — characters on the pixel engine.
import React from 'react';
import { Animated, View, type StyleProp, type ViewStyle } from 'react-native';
import type { CharacterId } from '../contracts/ids';
import { ART_DENSITY, type CharFrame, type FrameBuffer } from '../contracts/art';
import { createFrameBuffer, crop, outline } from '../pixel/framebuffer';
import { ell } from '../pixel/paint';
import { PixelImage } from '../pixel/PixelImage';
import { ANIM, BLINK_EVERY_MS, BLINK_MS, BOB_PX, NOVA_THINK_FPS, TALK_FPS } from '../a11y/stepped';
import { bobTransform, useFrameCycle, usePulse, useStepAnimation } from '../a11y/useStepAnimation';
import { drawCharacter } from './characters';

export type SpriteAnimate = 'bob' | 'talk' | 'none';

export interface SpriteProps {
  id: CharacterId;
  scale?: number;
  frame?: CharFrame; // base frame (default idle)
  animate?: SpriteAnimate;
  outlined?: boolean;
  /** 'head' = v3 `head()` face crop, 28×28 (top bar, module cards). */
  crop?: 'full' | 'head';
  /** Bob start offset in ms (v3 staggers the welcome banner by 0.25 s). */
  delayMs?: number;
  /** Standing in a scene: adds a soft shadow on the floor (it stays put while the sprite bobs). */
  grounded?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function spriteBuffer(id: CharacterId, frame: CharFrame, tick: number, outlined: boolean, part: 'full' | 'head'): FrameBuffer {
  let fb = drawCharacter(id, frame, tick);
  if (part === 'head') fb = crop(fb, 10, id === 'n' ? 10 : 1, 28, 28);
  return outlined ? outline(fb) : fb;
}

function floorShadow(): FrameBuffer {
  const fb = createFrameBuffer(40, 9);
  ell(fb, 20, 4, 19, 4, 'rgba(5,3,15,0.28)');
  ell(fb, 20, 4, 14, 2, 'rgba(5,3,15,0.35)');
  return fb;
}

export function Sprite({
  id,
  scale = 4,
  frame = 'idle',
  animate = 'none',
  outlined = false,
  crop: part = 'full',
  delayMs,
  grounded = false,
  accessibilityLabel,
  style,
  testID,
}: SpriteProps): React.JSX.Element {
  const moving = animate !== 'none';
  const talkTick = useFrameCycle(2, TALK_FPS, animate === 'talk');
  const thinkTick = useFrameCycle(3, NOVA_THINK_FPS, frame === 'think' && id === 'n');
  const blink = usePulse(BLINK_EVERY_MS, BLINK_MS, moving && frame === 'idle');
  const shown: CharFrame = frame !== 'idle' ? frame : animate === 'talk' && talkTick === 1 ? 'talk' : blink ? 'blink' : 'idle';
  const tick = frame === 'think' ? thinkTick : 0;
  const timing = animate === 'talk' ? ANIM.bobFast : ANIM.bob;
  const v = useStepAnimation({ ...timing, loop: true, play: moving, delayMs });
  const body = (
    <Animated.View testID={testID} style={[moving ? bobTransform(v, BOB_PX) : null, style]}>
      <PixelImage
        cacheKey={`ch:${id}:${shown}:${tick}:${outlined ? 'o' : '-'}:${part}`}
        draw={() => spriteBuffer(id, shown, tick, outlined, part)}
        scale={scale}
        density={ART_DENSITY}
        accessibilityLabel={accessibilityLabel}
      />
    </Animated.View>
  );
  if (!grounded) return body;
  return (
    <View style={{ alignItems: 'center' }}>
      <View pointerEvents="none" style={{ position: 'absolute', bottom: -scale }}>
        <PixelImage cacheKey="floor-shadow" draw={floorShadow} scale={scale} density={ART_DENSITY} />
      </View>
      {body}
    </View>
  );
}
