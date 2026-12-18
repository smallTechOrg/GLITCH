// v3 `.tgl`: feature/safeguard toggle with ON/OFF text tag (colour is never the only signal).
import React from 'react';
import { Animated, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { IconId } from '../contracts/art';
import { Icon } from '../art/Icon';
import { ANIM } from '../a11y/stepped';
import { spaceActivates } from '../a11y/spaceActivates';
import { useStepAnimation } from '../a11y/useStepAnimation';
import { border, colors, fontSize, shadows } from '../theme/tokens';
import { PixelText } from './PixelText';
import { useFocusRing } from './focus';

export interface ToggleTileProps {
  id: string; // testID toggle-<id>
  label: string;
  on: boolean;
  onToggle(): void;
  icon?: IconId;
  flash?: boolean; // FOCUS highlight
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function ToggleTile({ id, label, on, onToggle, icon, flash = false, disabled = false, style }: ToggleTileProps): React.JSX.Element {
  const f = useFocusRing();
  const fl = useStepAnimation({ ...ANIM.flash, loop: true, play: flash, restValue: 0 });
  return (
    <Pressable
      testID={`toggle-${id}`}
      onPress={disabled ? undefined : onToggle}
      disabled={disabled}
      onFocus={f.onFocus}
      onBlur={f.onBlur}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on, disabled }}
      aria-checked={on}
      aria-disabled={disabled}
      {...spaceActivates(onToggle, disabled)}
      style={[styles.tile, on ? styles.on : null, f.ring, style]}
    >
      {icon ? <Icon name={icon} scale={2} /> : null}
      <PixelText size={fontSize.small} style={styles.label}>{label}</PixelText>
      <View style={[styles.tag, on ? styles.tagOn : styles.tagOff]}>
        <PixelText size={fontSize.tiny} color={on ? colors.white : colors.mu}>{on ? 'ON' : 'OFF'}</PixelText>
      </View>
      {flash ? (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.flash, { opacity: fl.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 0] }) }]} />
      ) : null}
    </Pressable>
  );
}

const TILE_MIN = 40;

const styles = StyleSheet.create({
  tile: { minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4, paddingHorizontal: 12, minHeight: TILE_MIN, backgroundColor: colors.cd, borderWidth: border.width, borderRadius: border.radius, borderColor: colors.ln, boxShadow: shadows.panel },
  on: { borderColor: colors.ok },
  label: { flex: 1, minWidth: 0 },
  tag: { minWidth: 48, alignItems: 'center', borderWidth: border.thin, borderRadius: border.radius, paddingVertical: 2, paddingHorizontal: 6 },
  // OFF is a neutral setting, not a mistake, so it is not red.
  tagOn: { backgroundColor: colors.okDark, borderColor: colors.ok },
  tagOff: { backgroundColor: colors.deep, borderColor: colors.ln },
  flash: { borderWidth: 4, borderColor: colors.ac },
});
