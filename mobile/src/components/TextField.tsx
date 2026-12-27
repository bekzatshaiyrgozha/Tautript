import Ionicons from '@expo/vector-icons/Ionicons';
import { useState, type ReactNode, type Ref } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
  type TextStyle,
} from 'react-native';

import { useI18n } from '../i18n';
import { colors, radius, fonts } from '../theme';

type Props = TextInputProps & {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  error?: string;
  /** Password field with a show/hide button */
  secret?: boolean;
  /** Shown under the input (e.g. password strength) */
  below?: ReactNode;
  ref?: Ref<TextInputInstance>;
};

/** Labelled input: 52 px, soft fill, green border and icon while focused, red with a message on error. */
export function TextField({ label, icon, error, secret = false, below, style, ref, ...input }: Props) {
  const { t } = useI18n();
  const [hidden, setHidden] = useState(secret);
  const [focused, setFocused] = useState(false);
  const tint = error ? colors.error : focused ? colors.primary : colors.muted;

  return (
    <View style={styles.field}>
      <Text style={[styles.label, focused && styles.labelFocused]}>{label}</Text>
      <View style={[styles.box, focused && styles.boxFocused, error ? styles.boxError : null]}>
        {icon && <Ionicons name={icon} size={19} color={tint} />}
        <TextInput
          {...input}
          ref={ref}
          secureTextEntry={hidden}
          placeholderTextColor={colors.placeholder}
          accessibilityLabel={input.accessibilityLabel ?? label}
          onFocus={(e) => {
            setFocused(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            input.onBlur?.(e);
          }}
          style={[styles.input, webNoOutline, style]}
        />
        {secret && (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={10}
            style={styles.eye}
            accessibilityRole="button"
            accessibilityLabel={t(hidden ? 'auth.showPassword' : 'auth.hidePassword')}
          >
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={colors.muted} />
          </Pressable>
        )}
      </View>
      {below}
      {error ? (
        <View style={styles.errorRow}>
          <Ionicons name="alert-circle" size={14} color={colors.error} />
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** The browser's own focus ring would draw a second border inside ours ("auto" ignores the width). */
const webNoOutline = (Platform.OS === 'web' ? { outlineStyle: 'none', outlineWidth: 0 } : null) as TextStyle | null;

const styles = StyleSheet.create({
  field: { gap: 7 },
  label: { fontFamily: fonts.medium, fontSize: 14, color: colors.text, marginLeft: 2 },
  labelFocused: { color: colors.primaryDark },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 52,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: '#F7FAF8',
  },
  boxFocused: { borderColor: colors.primary, backgroundColor: colors.card, boxShadow: '0 0 0 4px rgba(60,122,107,0.13)' },
  boxError: { borderColor: colors.error, backgroundColor: '#FFF8F7' },
  input: { fontFamily: fonts.regular, flex: 1, height: '100%', fontSize: 16, color: colors.text },
  eye: { padding: 2 },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginLeft: 2 },
  error: { fontFamily: fonts.regular, flex: 1, fontSize: 13, color: colors.error },
});
