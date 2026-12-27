import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View, type TextInputInstance } from 'react-native';

import { DEMO_SOCIAL_PROFILE, type SocialProvider } from '../../api/auth';
import { AuthScreen } from '../../components/AuthScreen';
import { BottomSheet } from '../../components/BottomSheet';
import { LogoMark } from '../../components/Logo';
import { PrimaryButton } from '../../components/PrimaryButton';
import { TextField } from '../../components/TextField';
import { DEMO } from '../../config';
import { useI18n, type StringKey } from '../../i18n';
import { useAuth } from '../../state/auth';
import { authErrorKey, isValidEmail } from '../../state/authErrors';
import { colors, radius, fonts } from '../../theme';

const PROVIDERS: Record<
  SocialProvider,
  {
    name: string;
    icon: 'logo-apple' | 'logo-facebook';
    color: string;
    label: StringKey;
  }
> = {
  apple: {
    name: 'Apple',
    icon: 'logo-apple',
    color: '#000000',
    label: 'auth.apple',
  },
  facebook: {
    name: 'Facebook',
    icon: 'logo-facebook',
    color: '#1877F2',
    label: 'auth.facebook',
  },
};

export default function LoginScreen() {
  const { t } = useI18n();
  const { signIn, signInWithProvider } = useAuth();
  const passwordRef = useRef<TextInputInstance>(null);

  // Demo build: prefilled, so a visitor only has to press the button
  const [email, setEmail] = useState(DEMO ? 'demo@tautrip.kz' : '');
  const [password, setPassword] = useState(DEMO ? 'demo1234' : '');
  const [emailError, setEmailError] = useState(false);
  const [serverError, setServerError] = useState<StringKey | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [socialNotice, setSocialNotice] = useState(false);
  // Demo build: Apple / Facebook open our own sheet (no real provider page)
  const [socialSheet, setSocialSheet] = useState<SocialProvider | null>(null);

  const submit = async () => {
    setServerError(null);
    if (!isValidEmail(email)) {
      setEmailError(true);
      return;
    }
    setEmailError(false);
    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
    } catch (error) {
      setServerError(authErrorKey(error));
      setSubmitting(false);
    }
  };

  const openSocial = (provider: SocialProvider) => {
    if (DEMO) setSocialSheet(provider);
    else setSocialNotice(true);
  };

  const signInSocial = async (provider: SocialProvider) => {
    setServerError(null);
    try {
      await signInWithProvider(provider);
      // The root layout switches to the app once signed in
    } catch (error) {
      setServerError(authErrorKey(error));
      setSocialSheet(null);
    }
  };

  return (
    <AuthScreen
      photo="login"
      tall
      title={t('auth.loginTitle')}
      subtitle={t('auth.loginSubtitle')}
      error={serverError && t(serverError)}
      submitLabel={t('auth.loginTitle')}
      submitIcon="arrow-forward"
      submitting={submitting}
      canSubmit={email.trim().length > 0 && password.length > 0}
      onSubmit={submit}
      overlay={DEMO && <SocialDemoSheet provider={socialSheet} onSignIn={signInSocial} onClose={() => setSocialSheet(null)} />}
      footer={
        <>
          <View style={styles.divider}>
            <View style={styles.line} />
            <Text style={styles.dividerText}>{t('auth.or')}</Text>
            <View style={styles.line} />
          </View>

          <View style={styles.social}>
            {(['apple', 'facebook'] as const).map((p) => (
              <Pressable
                key={p}
                onPress={() => openSocial(p)}
                style={({ pressed }) => [styles.socialButton, { backgroundColor: PROVIDERS[p].color }, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityLabel={t(PROVIDERS[p].label)}
              >
                <Ionicons name={PROVIDERS[p].icon} size={20} color="#FFFFFF" />
                <Text style={styles.socialText}>{PROVIDERS[p].name}</Text>
              </Pressable>
            ))}
          </View>
          {socialNotice && <Text style={styles.notice}>{t('auth.socialSoon')}</Text>}

          <View style={styles.signupRow}>
            <Text style={styles.signupText}>{t('auth.noAccount')}</Text>
            <Pressable
              onPress={() => router.push('/register')}
              hitSlop={8}
              accessibilityRole="link"
              accessibilityLabel={t('auth.toRegister')}
            >
              <Text style={styles.link}>{t('auth.toRegister')}</Text>
            </Pressable>
          </View>
        </>
      }
    >
      {DEMO && (
        <View style={styles.demoPill}>
          <Ionicons name="sparkles" size={14} color={colors.primary} />
          <Text style={styles.demoText}>{t('auth.demoHint')}</Text>
        </View>
      )}
      <TextField
        label={t('auth.email')}
        icon="mail-outline"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          if (emailError && isValidEmail(text)) setEmailError(false);
        }}
        error={emailError ? t('auth.errEmailInvalid') : undefined}
        placeholder="example@mail.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <View style={styles.passwordBlock}>
        <TextField
          ref={passwordRef}
          label={t('auth.password')}
          icon="lock-closed-outline"
          value={password}
          onChangeText={setPassword}
          secret
          placeholder="••••••••"
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        <Pressable
          onPress={() => router.push('/forgot')}
          hitSlop={8}
          style={styles.forgot}
          accessibilityRole="link"
          accessibilityLabel={t('auth.forgot')}
        >
          <Text style={styles.forgotText}>{t('auth.forgot')}</Text>
        </Pressable>
      </View>
    </AuthScreen>
  );
}

type Phase = 'idle' | 'connecting' | 'verified' | 'welcome';

const SUCCESS = '#2E9E5B';
const DOTS = 5;
const nativeDriver = Platform.OS !== 'web';

/**
 * Demo build only: "Continue with Apple / Facebook" in our own sheet. Continue plays a short
 * sequence (connecting → verified → welcome, about 1.6 s) and then signs in with the demo profile.
 * It never asks for a password and does not imitate the provider's page — brand icon only.
 */
function SocialDemoSheet({
  provider,
  onSignIn,
  onClose,
}: {
  provider: SocialProvider | null;
  onSignIn: (provider: SocialProvider) => Promise<void>;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [phase, setPhase] = useState<Phase>('idle');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  // Keep the last provider while the sheet slides away, so its title doesn't switch to Apple
  const shown = useRef<SocialProvider>('apple');
  if (provider) shown.current = provider;
  const p = PROVIDERS[shown.current];
  const { name, email } = DEMO_SOCIAL_PROFILE;
  const initials = name
    .split(' ')
    .map((w) => w[0])
    .join('');
  const busy = phase !== 'idle';
  const done = phase === 'verified' || phase === 'welcome';

  const flow = useRef(new Animated.Value(0)).current; // dots travelling provider → TauTrip
  const ring = useRef(new Animated.Value(0)).current; // pulse around the provider icon
  const check = useRef(new Animated.Value(0)).current; // green check scaling in
  const status = useRef(new Animated.Value(1)).current; // status line fade-in on each phase

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  // Fresh state every time the sheet opens; stop the sequence when it closes
  useEffect(() => {
    clearTimers();
    setPhase('idle');
  }, [provider]);
  useEffect(() => clearTimers, []);

  useEffect(() => {
    if (!provider || done) return;
    flow.setValue(0);
    const loop = Animated.loop(
      Animated.timing(flow, {
        toValue: 1,
        duration: phase === 'connecting' ? 620 : 1600,
        easing: Easing.linear,
        useNativeDriver: nativeDriver,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [provider, phase, done, flow]);

  useEffect(() => {
    ring.setValue(0);
    if (phase !== 'connecting') return;
    const loop = Animated.loop(
      Animated.timing(ring, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.quad),
        useNativeDriver: nativeDriver,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [phase, ring]);

  useEffect(() => {
    if (done) {
      Animated.spring(check, {
        toValue: 1,
        friction: 5,
        tension: 140,
        useNativeDriver: nativeDriver,
      }).start();
    } else {
      check.setValue(0);
    }
  }, [done, check]);

  useEffect(() => {
    status.setValue(0);
    Animated.timing(status, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: nativeDriver,
    }).start();
  }, [phase, status]);

  const start = () => {
    if (busy || !provider) return;
    const chosen = provider;
    setPhase('connecting');
    timers.current = [
      setTimeout(() => setPhase('verified'), 750),
      setTimeout(() => setPhase('welcome'), 1200),
      setTimeout(() => onSignIn(chosen), 1650),
    ];
  };

  const close = () => {
    if (!busy) onClose();
  };

  const ringStyle = {
    opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
    transform: [
      {
        scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }),
      },
    ],
  };
  const tilePulse = {
    transform: [
      {
        scale: ring.interpolate({
          inputRange: [0, 0.5, 1],
          outputRange: [1, 1.07, 1],
        }),
      },
    ],
  };
  const statusStyle = {
    opacity: status,
    transform: [
      {
        translateY: status.interpolate({
          inputRange: [0, 1],
          outputRange: [6, 0],
        }),
      },
    ],
  };

  return (
    <BottomSheet visible={provider !== null} title={t('auth.socialTitle', { provider: p.name })} onClose={close}>
      <View style={styles.demoBadge}>
        <Ionicons name="flask-outline" size={12} color={colors.warningText} />
        <Text style={styles.demoBadgeText}>{t('auth.socialDemo')}</Text>
      </View>

      <View style={styles.connect}>
        <View style={styles.tileWrap}>
          <Animated.View style={[styles.ring, { backgroundColor: p.color }, ringStyle]} />
          <Animated.View style={[styles.brandTile, { backgroundColor: p.color }, tilePulse]}>
            <Ionicons name={p.icon} size={32} color="#FFFFFF" />
          </Animated.View>
        </View>

        <View style={styles.track}>
          {Array.from({ length: DOTS }, (_, i) => {
            const c = (i + 0.5) / DOTS;
            return (
              <Animated.View
                key={i}
                style={[
                  styles.dot,
                  {
                    opacity: Animated.multiply(
                      flow.interpolate({
                        inputRange: [c - 0.35, c, c + 0.35],
                        outputRange: [0.25, 1, 0.25],
                        extrapolate: 'clamp',
                      }),
                      check.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 0],
                        extrapolate: 'clamp',
                      }),
                    ),
                    transform: [
                      {
                        scale: flow.interpolate({
                          inputRange: [c - 0.35, c, c + 0.35],
                          outputRange: [0.75, 1.3, 0.75],
                          extrapolate: 'clamp',
                        }),
                      },
                    ],
                  },
                ]}
              />
            );
          })}
          <Animated.View
            style={[
              styles.check,
              {
                opacity: check.interpolate({
                  inputRange: [0, 0.3, 1],
                  outputRange: [0, 1, 1],
                  extrapolate: 'clamp',
                }),
                transform: [{ scale: check }],
              },
            ]}
          >
            <Ionicons name="checkmark" size={20} color="#FFFFFF" />
          </Animated.View>
        </View>

        <View style={styles.appTile}>
          <LogoMark size={64} />
        </View>
      </View>

      <Animated.View style={[styles.status, statusStyle]}>
        {phase === 'idle' && <Text style={styles.statusLine}>{t('auth.socialLine')}</Text>}
        {phase === 'connecting' && <Text style={styles.statusStrong}>{t('auth.socialConnecting', { provider: p.name })}</Text>}
        {phase === 'verified' && (
          <View style={styles.statusRow}>
            <Ionicons name="shield-checkmark" size={18} color={SUCCESS} />
            <Text style={[styles.statusStrong, { color: SUCCESS }]}>{t('auth.socialVerified')}</Text>
          </View>
        )}
        {phase === 'welcome' && <Text style={styles.statusWelcome}>{t('auth.socialWelcome', { name })}</Text>}
      </Animated.View>

      <View style={[styles.profileCard, done && styles.profileCardDone]}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={styles.profileInfo}>
          <Text style={styles.profileCaption}>{t('auth.socialShared')}</Text>
          <Text style={styles.profileName} numberOfLines={1}>
            {name}
          </Text>
          <Text style={styles.profileEmail} numberOfLines={1}>
            {email}
          </Text>
        </View>
        {done && <Ionicons name="checkmark-circle" size={22} color={SUCCESS} />}
      </View>

      <PrimaryButton
        label={done ? t('auth.socialVerified') : t('auth.socialContinue', { name })}
        icon={done ? 'checkmark-circle' : 'arrow-forward'}
        loading={phase === 'connecting'}
        onPress={start}
        style={[styles.sheetButton, { backgroundColor: done ? SUCCESS : colors.primaryDark }]}
      />
      <Pressable onPress={close} disabled={busy} hitSlop={6} style={[styles.cancel, busy && styles.hidden]} accessibilityRole="button">
        <Text style={styles.cancelText}>{t('auth.socialCancel')}</Text>
      </Pressable>

      <View style={styles.footnote}>
        <Ionicons name="lock-closed-outline" size={13} color={colors.muted} />
        <Text style={styles.footnoteText}>{t('auth.socialNoPassword', { provider: p.name })}</Text>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.8 },
  demoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'stretch',
    backgroundColor: colors.primarySoft,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  demoText: {
    fontFamily: fonts.regular,
    flex: 1,
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.primaryDark,
  },
  passwordBlock: { gap: 10 },
  forgot: { alignSelf: 'flex-end', marginRight: 2 },
  forgotText: {
    fontFamily: fonts.medium,
    fontSize: 13.5,
    color: colors.primary,
  },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  social: { flexDirection: 'row', gap: 12 },
  socialButton: {
    flex: 1,
    height: 50,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  socialText: { fontFamily: fonts.medium, color: '#FFFFFF', fontSize: 15 },
  notice: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
  },
  signupRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  signupText: { fontFamily: fonts.regular, fontSize: 15, color: colors.muted },
  link: { fontFamily: fonts.bold, fontSize: 15, color: colors.primary },

  // Demo social sheet
  demoBadge: {
    position: 'absolute',
    top: 25,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.warning,
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  demoBadgeText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 0.4,
    color: colors.warningText,
  },
  connect: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 10,
    paddingBottom: 2,
  },
  tileWrap: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: { position: 'absolute', width: 64, height: 64, borderRadius: 20 },
  brandTile: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 6px 14px rgba(0,0,0,0.18)',
  },
  appTile: {
    borderRadius: 18,
    overflow: 'hidden',
    boxShadow: '0 6px 14px rgba(31,77,64,0.25)',
  },
  track: {
    width: 96,
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  check: {
    position: 'absolute',
    left: 33,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: SUCCESS,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 0 0 5px rgba(46,158,91,0.18)',
  },
  status: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  statusLine: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
    textAlign: 'center',
  },
  statusStrong: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.text,
    textAlign: 'center',
  },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusWelcome: {
    fontFamily: fonts.bold,
    fontSize: 18,
    lineHeight: 22,
    color: colors.primaryDark,
    textAlign: 'center',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: '#F7FAF8',
    padding: 12,
  },
  profileCardDone: { borderColor: SUCCESS, backgroundColor: '#EFF8F2' },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.bold, fontSize: 17, color: '#FFFFFF' },
  profileInfo: { flex: 1, gap: 1 },
  profileCaption: {
    fontFamily: fonts.medium,
    fontSize: 10.5,
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  profileName: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  profileEmail: {
    fontFamily: fonts.regular,
    fontSize: 13.5,
    color: colors.muted,
  },
  sheetButton: { height: 54, marginTop: 2 },
  cancel: { alignSelf: 'center', paddingVertical: 2 },
  hidden: { opacity: 0 },
  cancelText: { fontFamily: fonts.medium, fontSize: 15, color: colors.muted },
  footnote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: -2,
  },
  footnoteText: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    flexShrink: 1,
    textAlign: 'center',
  },
});
