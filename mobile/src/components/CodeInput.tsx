import { Fragment, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, TextInput, View, type TextInputInstance, type TextStyle } from 'react-native';

import { useI18n } from '../i18n';
import { colors, radius, fonts } from '../theme';

const LENGTH = 6;

type Props = { value: string; onChange: (code: string) => void; error?: boolean; autoFocus?: boolean };

/** 6 boxes (3 – 3) over one hidden input; iOS can fill the code from Messages/Mail. */
export function CodeInput({ value, onChange, error = false, autoFocus = true }: Props) {
  const { t } = useI18n();
  const inputRef = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);
  const digits = value.split('');
  const current = Math.min(value.length, LENGTH - 1);

  return (
    <Pressable onPress={() => inputRef.current?.focus()} style={styles.row} accessibilityRole="none">
      {Array.from({ length: LENGTH }, (_, i) => {
        const filled = digits[i] !== undefined;
        const active = focused && i === current;
        return (
          <Fragment key={i}>
            {i === 3 && <View style={styles.dash} />}
            <View style={[styles.box, filled && styles.filled, active && styles.active, error && styles.error]}>
              {filled ? <Text style={styles.digit}>{digits[i]}</Text> : active ? <Caret /> : null}
            </View>
          </Fragment>
        );
      })}
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, LENGTH))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={LENGTH}
        autoFocus={autoFocus}
        caretHidden
        accessibilityLabel={t('signup.enterCode')}
        style={[styles.hiddenInput, webNoOutline]}
      />
    </Pressable>
  );
}

/** Blinking cursor in the empty focused box. */
function Caret() {
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const blink = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0, duration: 450, delay: 300, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(opacity, { toValue: 1, duration: 450, useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    blink.start();
    return () => blink.stop();
  }, [opacity]);
  return <Animated.View style={[styles.caret, { opacity }]} />;
}

const webNoOutline = (
  Platform.OS === 'web' ? { outlineStyle: 'none', outlineWidth: 0, color: 'transparent' } : null
) as TextStyle | null;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  dash: { width: 10, height: 2, borderRadius: 1, backgroundColor: colors.inputBorder, opacity: 0.5, marginHorizontal: 4 },
  box: {
    flex: 1,
    maxWidth: 50,
    height: 58,
    marginHorizontal: 3,
    borderRadius: radius.md,
    backgroundColor: '#F7FAF8',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  filled: { backgroundColor: colors.primarySoft, borderColor: '#BFD7CD' },
  active: { borderColor: colors.primary, backgroundColor: colors.card, boxShadow: '0 0 0 4px rgba(60,122,107,0.13)' },
  error: { borderColor: colors.error, backgroundColor: '#FFF8F7' },
  digit: { fontFamily: fonts.bold, fontSize: 24, color: colors.primaryDark },
  caret: { width: 2, height: 24, borderRadius: 1, backgroundColor: colors.primary },
  hiddenInput: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0.01 },
});
