// Drop zones are sunken wells tinted with their own colour: quiet when empty, full colour when an
// item is held over them or they are complete.
import type { ViewStyle } from 'react-native';
import { mix } from '../pixel/paint';
import { colors } from '../theme/tokens';

export function zoneColors(color: string, hovered: boolean, full: boolean): ViewStyle {
  return {
    borderColor: hovered || full ? color : mix(colors.bg2, color, 0.6),
    backgroundColor: mix(colors.deep, color, hovered ? 0.3 : 0.1),
  };
}
