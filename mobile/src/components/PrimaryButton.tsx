import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radius, fonts } from '../theme';

type Props = {
  label: string;
  onPress: () => void;
  /** `light`: white button for photo backgrounds */
  variant?: 'solid' | 'outline' | 'accent' | 'light';
  disabled?: boolean;
  /** Spinner instead of the label (also blocks presses) */
  loading?: boolean;
  /** Icon after the label, e.g. "arrow-forward" */
  icon?: keyof typeof Ionicons.glyphMap;
  style?: StyleProp<ViewStyle>;
};

export function PrimaryButton({ label, onPress, variant = 'solid', disabled = false, loading = false, icon, style }: Props) {
  const dark = variant === 'outline' || variant === 'light';
  const contentColor = variant === 'outline' ? colors.text : variant === 'light' ? colors.primaryDark : '#FFFFFF';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        variant === 'outline' && styles.outline,
        variant === 'accent' && styles.accent,
        variant === 'light' && styles.light,
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={dark ? colors.primary : '#FFFFFF'} />
      ) : (
        <>
          <Text style={[styles.text, { color: contentColor }]}>{label}</Text>
          {icon && <Ionicons name={icon} size={18} color={contentColor} />}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outline: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.inputBorder },
  accent: { backgroundColor: colors.accent },
  light: { backgroundColor: '#FFFFFF' },
  disabled: { backgroundColor: colors.disabled },
  pressed: { opacity: 0.8 },
  text: { fontFamily: fonts.medium, fontSize: 16, color: '#FFFFFF' },
});
