import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar } from 'expo-status-bar';
import { useId, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type TextStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useI18n } from '../i18n';
import { colors, radius, fonts } from '../theme';
import { LandscapeArt, type Art } from './LandscapeArt';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Logo } from './Logo';
import { StepBar } from './StepBar';

// ---------- Photos of the entry screens ----------

export type EntryPhoto = 'login' | 'register' | 'forgot' | 'onb1' | 'onb2' | 'onb3';

/**
 * Real landscape photos (assets/photos). Set one to `null` to draw the illustrated scene below
 * instead — never require() a file that isn't there, it breaks the bundle.
 */
const PHOTOS: Record<EntryPhoto, ImageSourcePropType | null> = {
  login: require('../../assets/photos/kolsai.jpg'),
  register: require('../../assets/photos/butakovka.jpg'),
  forgot: require('../../assets/photos/bao.jpg'),
  onb1: require('../../assets/photos/hero.jpg'), // all tours around Almaty
  onb2: require('../../assets/photos/charyn.jpg'), // compare, pack, go — the canyon road
  onb3: require('../../assets/photos/kok-zhailau.jpg'), // gear for camping
};

const FALLBACK_ART: Record<EntryPhoto, Art> = {
  login: 'peak',
  register: 'lakes',
  forgot: 'lake',
  onb1: 'peak',
  onb2: 'lakes',
  onb3: 'gorge',
};

/**
 * Full-size landscape photo with a dark gradient (top for the logo, bottom for white text).
 * `bottom` is how dark the lower edge gets (0..1).
 */
export function PhotoBackdrop({ photo, bottom = 0.92 }: { photo: EntryPhoto; bottom?: number }) {
  const id = `shade-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const source = PHOTOS[photo];
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {source ? (
        <Image source={source} style={styles.photo} resizeMode="cover" />
      ) : (
        <LandscapeArt art={FALLBACK_ART[photo]} style={StyleSheet.absoluteFill} />
      )}
      <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 1 1" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#0B1A14" stopOpacity={0.5} />
            <Stop offset="0.2" stopColor="#0B1A14" stopOpacity={0.06} />
            <Stop offset="0.42" stopColor="#0B1A14" stopOpacity={0.14} />
            <Stop offset="0.66" stopColor="#0B1A14" stopOpacity={bottom * 0.62} />
            <Stop offset="1" stopColor="#0B1A14" stopOpacity={bottom} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="1" height="1" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Round frosted back button for photo headers. */
export function GlassBackButton({ onPress }: { onPress: () => void }) {
  const { t } = useI18n();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.back, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={t('common.back')}
    >
      <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
    </Pressable>
  );
}

// ---------- Layout ----------

type Props = {
  title: string;
  subtitle?: string;
  /** Landscape behind the header */
  photo: EntryPhoto;
  /** Tall header with the logo (sign in) or a shorter one with a back button (other screens) */
  tall?: boolean;
  /** Back arrow (top left); hidden when not given */
  onBack?: () => void;
  /** Sign-up progress 1..3 */
  step?: number;
  /** Names of the sign-up steps, shown under the progress circles */
  stepLabels?: string[];
  error?: string | null;
  submitLabel: string;
  submitIcon?: keyof typeof Ionicons.glyphMap;
  submitting?: boolean;
  /** Muted button until the form is filled in */
  canSubmit?: boolean;
  onSubmit: () => void;
  /** Push the button to the bottom of the screen (sign-up steps) */
  buttonAtBottom?: boolean;
  footer?: ReactNode;
  /** Sheets/dialogs — rendered outside the scroll view so they cover the whole screen */
  overlay?: ReactNode;
  children: ReactNode;
};

/**
 * Sign in / Sign up / Reset: a landscape photo header with the logo and the title,
 * and a white card with rounded corners sliding over it that holds the form.
 */
export function AuthScreen({
  title,
  subtitle,
  photo,
  tall = false,
  onBack,
  step,
  stepLabels,
  error,
  submitLabel,
  submitIcon,
  submitting = false,
  canSubmit = true,
  onSubmit,
  buttonAtBottom = false,
  footer,
  overlay,
  children,
}: Props) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const disabled = submitting || !canSubmit;

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={[styles.hero, tall && styles.heroTall, { paddingTop: insets.top + 12 }]}>
            <PhotoBackdrop photo={photo} bottom={0.78} />
            <View style={styles.topBar}>
              <View style={styles.topLeft}>
                {onBack && <GlassBackButton onPress={onBack} />}
                <Logo size={tall ? 34 : 28} light />
              </View>
              <LanguageSwitcher compact light />
            </View>
            <View style={styles.heading}>
              {step !== undefined && (
                <View style={styles.kicker}>
                  <Text style={styles.kickerText}>{t('reg.stepOf', { n: step, total: 3 })}</Text>
                </View>
              )}
              <Text style={[styles.title, tall && styles.titleTall]}>{title}</Text>
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
          </View>

          <View style={[styles.card, { paddingBottom: 24 + insets.bottom }]}>
            {step !== undefined && <StepBar step={step} labels={stepLabels} />}

            {error ? (
              <View style={styles.errorBox} accessibilityRole="alert">
                <Ionicons name="alert-circle" size={18} color={colors.error} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.form}>{children}</View>

            {buttonAtBottom && <View style={styles.flex} />}

            <Pressable
              onPress={onSubmit}
              disabled={disabled}
              style={({ pressed }) => [styles.button, disabled && styles.buttonDisabled, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={submitLabel}
              accessibilityState={{ disabled, busy: submitting }}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={styles.buttonText}>{submitLabel}</Text>
                  {submitIcon && <Ionicons name={submitIcon} size={19} color="#FFFFFF" />}
                </>
              )}
            </Pressable>

            {footer}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {overlay}
    </View>
  );
}

const CARD_OVERLAP = 26;

/** Soft shadow under white text on photos (react-native-web wants the CSS shorthand). */
export const textShadow = (
  Platform.OS === 'web'
    ? { textShadow: '0 1px 8px rgba(0,0,0,0.28)' }
    : { textShadowColor: 'rgba(0,0,0,0.28)', textShadowRadius: 8 }
) as TextStyle;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.card },
  flex: { flex: 1 },
  content: { flexGrow: 1 },
  photo: { width: '100%', height: '100%' },
  pressed: { opacity: 0.8 },

  hero: {
    paddingHorizontal: 20,
    paddingBottom: CARD_OVERLAP + 22,
    gap: 22,
    backgroundColor: colors.primaryDark,
    overflow: 'hidden',
  },
  heroTall: { minHeight: 250, justifyContent: 'space-between' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 38 },
  topLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flexShrink: 1 },
  back: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10,26,20,0.38)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  heading: { gap: 6 },
  kicker: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(10,26,20,0.38)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    marginBottom: 2,
  },
  kickerText: { fontFamily: fonts.bold, fontSize: 11.5, letterSpacing: 0.8, color: '#FFFFFF', textTransform: 'uppercase' },
  title: {
    fontFamily: fonts.bold,
    fontSize: 26,
    lineHeight: 32,
    color: '#FFFFFF',
    letterSpacing: -0.4,
    ...textShadow,
  },
  titleTall: { fontSize: 32, lineHeight: 38 },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 21,
    color: 'rgba(255,255,255,0.88)',
    ...textShadow,
  },

  card: {
    flexGrow: 1,
    marginTop: -CARD_OVERLAP,
    paddingHorizontal: 24,
    paddingTop: 24,
    gap: 18,
    backgroundColor: colors.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FDECEA',
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: { fontFamily: fonts.medium, flex: 1, fontSize: 14, color: colors.error },
  form: { gap: 16 },
  button: {
    height: 54,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryDark,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 8px 18px rgba(31,77,64,0.3)',
  },
  buttonDisabled: { backgroundColor: '#B3C6BE', boxShadow: 'none' },
  buttonText: { fontFamily: fonts.medium, color: '#FFFFFF', fontSize: 16 },
});
