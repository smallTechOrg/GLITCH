// Renders a memoised framebuffer PNG so its pixels stay even on every screen.
// Native bakes an integer upscale into the PNG. On the web, see `pixelFit`.
import React, { useMemo } from 'react';
import { Image, Platform, type ImageStyle, type StyleProp } from 'react-native';
import type { FrameBuffer } from '../contracts/art';
import { DPR } from '../theme/tokens';
import { pixelAsset } from './png';

export interface PixelImageProps {
  /** Unique memo key for this artwork (e.g. 'ic:heart', 'sc:lab:0'). */
  cacheKey: string;
  draw: () => FrameBuffer;
  /** Integer display scale (display size = source px × scale / density) unless width/height given. */
  scale?: number;
  /** Art pixels per layout pixel at scale 1 (2 for the double-resolution art). */
  density?: number;
  width?: number | `${number}%`;
  height?: number | `${number}%`;
  resizeMode?: 'cover' | 'contain' | 'stretch';
  style?: StyleProp<ImageStyle>;
  /** Pixel images are decorative unless labelled (hearts, stars, lever chips, energy). */
  accessibilityLabel?: string;
  testID?: string;
}

/** Largest size change accepted to land on whole screen pixels. */
const SNAP_TOLERANCE = 0.21;
/** Pre-upscale used when a size can't be snapped: the browser then only softens the seams. */
const SOFT_BAKE = 4;

/**
 * CSS px per art pixel. Art is only even when each art pixel covers a whole number of screen
 * pixels (at 125 % scaling a 24 px icon covers 30, so some of its pixels would be fatter than
 * others). Sizes snap to the nearest whole number when that changes them by ≤ 21 %.
 */
export function pixelFit(scale: number, density: number, dpr: number = DPR): { px: number; crisp: boolean } {
  const ideal = (scale * dpr) / density;
  const n = Math.max(1, Math.ceil(ideal - 0.5)); // halves round down, so layouts never grow
  if (Math.abs(n / ideal - 1) <= SNAP_TOLERANCE) return { px: n / dpr, crisp: true };
  return { px: scale / density, crisp: false };
}

const WEB = Platform.OS === 'web';
const CRISP = { imageRendering: 'pixelated' } as unknown as ImageStyle;
const SOFT = { imageRendering: 'auto' } as unknown as ImageStyle;

export function PixelImage({
  cacheKey,
  draw,
  scale = 1,
  density = 1,
  width,
  height,
  resizeMode = 'stretch',
  style,
  accessibilityLabel,
  testID,
}: PixelImageProps): React.JSX.Element {
  const s = Math.max(1, Math.floor(scale));
  const fluid = width !== undefined || height !== undefined;
  const fit = WEB ? pixelFit(s, density) : { px: s / density, crisp: true };
  // Fluid art (scenes) fills its frame at any ratio, so it stays nearest-neighbour.
  const crisp = fluid || fit.crisp;
  const bake = WEB ? (crisp ? 1 : SOFT_BAKE) : Math.min(s, 8);
  // `draw` is intentionally not a dependency: the cache key identifies the artwork.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const asset = useMemo(() => pixelAsset(cacheKey, draw, bake), [cacheKey, bake]);
  const labelled = !!accessibilityLabel;
  return (
    <Image
      testID={testID}
      source={{ uri: asset.uri, width: asset.w * asset.scale, height: asset.h * asset.scale }}
      resizeMode={resizeMode}
      fadeDuration={0}
      accessible={labelled}
      accessibilityRole={labelled ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityElementsHidden={!labelled}
      importantForAccessibility={labelled ? 'yes' : 'no-hide-descendants'}
      aria-hidden={!labelled}
      style={[{ width: width ?? asset.w * fit.px, height: height ?? asset.h * fit.px }, WEB ? (crisp ? CRISP : SOFT) : null, style]}
    />
  );
}
