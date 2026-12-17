// Text in the pixel font. `long` text honours the READABLE FONT setting (system sans 16 px).
import React from 'react';
import { Text, type StyleProp, type TextProps, type TextStyle } from 'react-native';
import { useGlitchStore } from '../state/store';
import { longTextStyle, pixelText } from '../theme/fonts';
import { colors, fontSize } from '../theme/tokens';

export interface PixelTextProps extends TextProps {
  size?: number;
  color?: string;
  long?: boolean;
  /**
   * Marks emphasis. The pixel font has one weight, and the old faux-bold text-shadow smeared
   * glyphs unevenly, so emphasis is carried by size and colour and the glyphs stay uniform.
   */
  bold?: boolean;
  style?: StyleProp<TextStyle>;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function PixelText({ size = fontSize.body, color = colors.tx, long = false, bold: _bold = false, style, ...rest }: PixelTextProps): React.JSX.Element {
  const readable = useGlitchStore((s) => s.settings.readableFont);
  const base: TextStyle = long ? longTextStyle(readable, size) : pixelText(size);
  return <Text {...rest} style={[base, { color }, style]} />;
}
