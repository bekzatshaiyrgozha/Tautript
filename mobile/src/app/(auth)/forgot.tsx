import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { passwordForgot } from '../../api/auth';
import { AuthScreen } from '../../components/AuthScreen';
import { CodeInput } from '../../components/CodeInput';
import { PasswordStrength } from '../../components/PasswordStrength';
import { TextField } from '../../components/TextField';
import { DEMO } from '../../config';
import { useI18n, type StringKey } from '../../i18n';
import { useAuth } from '../../state/auth';
import { authErrorKey, isValidEmail } from '../../state/authErrors';
import { colors, radius, fonts } from '../../theme';

const HOW: [keyof typeof Ionicons.glyphMap, StringKey][] = [
  ['mail-outline', 'forgot.how1'],
  ['keypad-outline', 'forgot.how2'],
  ['lock-open-outline', 'forgot.how3'],
];

/** Forgot password: email → code + new password → signed in. */
export default function ForgotScreen() {
  const { t } = useI18n();
  const { resetPassword } = useAuth();

  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [error, setError] = useState<StringKey | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const toLogin = () => (router.canGoBack() ? router.back() : router.replace('/login'));

  const run = async (action: () => Promise<void>) => {
    setError(null);
    setSubmitting(true);
    try {
      await action();
    } catch (e) {
      setError(authErrorKey(e));
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 'reset') {
    return (
      <AuthScreen
        photo="forgot"
        onBack={() => setStep('email')}
        title={t('forgot.title')}
        error={error && t(error)}
        submitLabel={t('forgot.save')}
        submitIcon="checkmark"
        submitting={submitting}
        canSubmit={code.length === 6 && password.length >= 8}
        onSubmit={() => run(() => resetPassword(email.trim(), code, password))}
        buttonAtBottom
      >
        <View style={styles.sentTo}>
          <View style={styles.sentIcon}>
            <Ionicons name="mail-unread-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.sentBody}>
            <Text style={styles.sentText}>{t('signup.codeSent')}</Text>
            <Text style={styles.sentEmail} numberOfLines={1}>
              {email.trim()}
            </Text>
          </View>
        </View>
        <View style={styles.group}>
          <Text style={styles.label}>{t('signup.enterCode')}</Text>
          <CodeInput value={code} onChange={setCode} error={error !== null} />
        </View>
        {devCode && (
          <Pressable
            onPress={DEMO ? () => setCode(devCode) : undefined}
            disabled={!DEMO}
            style={({ pressed }) => [styles.devBox, pressed && styles.pressed]}
            accessibilityRole={DEMO ? 'button' : 'text'}
          >
            <Ionicons name={DEMO ? 'sparkles' : 'construct-outline'} size={15} color={colors.warningText} />
            <Text style={styles.devText}>{DEMO ? t('reg.demoCode', { code: devCode }) : t('signup.devCode', { code: devCode })}</Text>
          </Pressable>
        )}
        <TextField
          label={t('forgot.newPassword')}
          icon="lock-closed-outline"
          value={password}
          onChangeText={setPassword}
          secret
          placeholder="••••••••"
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          below={<PasswordStrength password={password} />}
        />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      photo="forgot"
      onBack={toLogin}
      title={t('forgot.title')}
      subtitle={t('forgot.subtitle')}
      error={error && t(error)}
      submitLabel={t('forgot.send')}
      submitIcon="paper-plane-outline"
      submitting={submitting}
      canSubmit={isValidEmail(email)}
      onSubmit={() =>
        run(async () => {
          const response = await passwordForgot(email.trim());
          setDevCode(response.dev_code);
          setStep('reset');
        })
      }
      buttonAtBottom
      footer={
        <View style={styles.loginRow}>
          <Text style={styles.loginText}>{t('forgot.remembered')}</Text>
          <Pressable onPress={toLogin} hitSlop={8} accessibilityRole="link" accessibilityLabel={t('reg.toLogin')}>
            <Text style={styles.loginLink}>{t('reg.toLogin')}</Text>
          </Pressable>
        </View>
      }
    >
      <TextField
        label={t('auth.email')}
        icon="mail-outline"
        value={email}
        onChangeText={setEmail}
        placeholder="example@mail.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
      />
      <View style={styles.how}>
        <Text style={styles.howTitle}>{t('forgot.how')}</Text>
        {HOW.map(([icon, key], i) => (
          <View key={key} style={styles.howRow}>
            <View style={styles.howIcon}>
              <Ionicons name={icon} size={18} color={colors.primary} />
            </View>
            <Text style={styles.howText}>{t(key)}</Text>
            <Text style={styles.howNumber}>{i + 1}</Text>
          </View>
        ))}
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.75 },
  how: {
    gap: 10,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: '#F7FAF8',
    borderWidth: 1,
    borderColor: colors.border,
  },
  howTitle: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  howRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  howIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  howText: {
    fontFamily: fonts.medium,
    flex: 1,
    fontSize: 14,
    lineHeight: 19,
    color: colors.text,
  },
  howNumber: { fontFamily: fonts.bold, fontSize: 13, color: colors.border },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  loginText: { fontFamily: fonts.regular, fontSize: 15, color: colors.muted },
  loginLink: { fontFamily: fonts.bold, fontSize: 15, color: colors.primary },
  label: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.text,
    marginLeft: 2,
  },
  group: { gap: 10 },
  sentTo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
  },
  sentIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sentBody: { flex: 1, gap: 2 },
  sentText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: colors.primaryDark,
  },
  sentEmail: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.primaryDark,
  },
  devBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.warning,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  devText: {
    fontFamily: fonts.medium,
    flex: 1,
    fontSize: 13,
    color: colors.warningText,
  },
});
