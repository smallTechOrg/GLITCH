// v3 `.say` speech bubble: white / pink (bad) / green (good), pops on change; polite live region.
import React from 'react';
import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { Mood } from '../contracts/ids';
import { ANIM } from '../a11y/stepped';
import { useStepAnimation } from '../a11y/useStepAnimation';
import { border, colors, fontSize } from '../theme/tokens';
import { PixelText } from './PixelText';

export interface SpeechBubbleProps {
  text: string;
  mood?: Mood;
  /** Bump to replay the pop even when the text repeats. */
  version?: number;
  testID?: string;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode; // e.g. the ASK NOVA WHY stub chip
}

const EDGE: Record<Mood, string> = { neutral: colors.sayEdge, bad: colors.no, good: colors.ok };
const BG: Record<Mood, string> = { neutral: colors.sayBg, bad: colors.sayBad, good: colors.sayGood };

export function SpeechBubble({ text, mood = 'neutral', version = 0, testID = 'say-bubble', style, children }: SpeechBubbleProps): React.JSX.Element {
  const v = useStepAnimation({ ...ANIM.sayPop, trigger: `${version}:${text}` });
  const scale = v.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.6, 1.08, 1] });
  return (
    <Animated.View testID={testID} accessibilityLiveRegion="polite" aria-live="polite" style={[styles.say, { backgroundColor: BG[mood], borderColor: EDGE[mood], transform: [{ scale }] }, style]}>
      <View pointerEvents="none" style={[styles.tail, { backgroundColor: EDGE[mood] }]} />
      <PixelText long size={fontSize.small} color={colors.ink}>{text}</PixelText>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  say: { paddingVertical: 8, paddingHorizontal: 12, borderWidth: border.width, borderRadius: border.radius, minHeight: 40, justifyContent: 'center' },
  // Stepped tail pointing at whoever is speaking (always on the left).
  tail: { position: 'absolute', left: -8, top: '50%', width: 5, height: 10, marginTop: -5 },
});
