import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type TextInputInstance } from 'react-native';

import { PREFERENCES, signupStart, signupVerify, type Preference } from '../../api/auth';
import { AuthScreen } from '../../components/AuthScreen';
import { BottomSheet } from '../../components/BottomSheet';
import { CodeInput } from '../../components/CodeInput';
import { PasswordStrength } from '../../components/PasswordStrength';
import { PrimaryButton } from '../../components/PrimaryButton';
import { TextField } from '../../components/TextField';
import { DEMO } from '../../config';
import { useI18n, type StringKey } from '../../i18n';
import { useAuth } from '../../state/auth';
import { authErrorKey, errorCode, formatBirthdayInput, isValidEmail, isValidTag, parseBirthday } from '../../state/authErrors';
import { colors, radius, fonts } from '../../theme';

type Step = 1 | 2 | 3;
type FieldErrors = Partial<Record<'email' | 'tag' | 'password' | 'terms' | 'name' | 'birthday', StringKey>>;

const RESEND_SECONDS = 60;

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

const PREFERENCE_ICONS: Record<Preference, IconName> = {
  peaks: 'image-filter-hdr',
  lakes: 'waves',
  waterfalls: 'waterfall',
  camping: 'tent',
  climbing: 'carabiner',
  easy_walks: 'walk',
  winter: 'snowflake',
  glaciers: 'snowflake-variant',
};

const STEP_LABELS: StringKey[] = ['reg.step1', 'reg.step2', 'reg.step3'];
const TILE_GAP = 8;

/** Interest tile: icon in a circle above the name; a check badge in the corner when picked. */
function InterestTile({
  label,
  icon,
  selected,
  width,
  onPress,
}: {
  label: string;
  icon: IconName;
  selected: boolean;
  width: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.tile, { width }, selected && styles.tileSelected, pressed && styles.pressed]}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
    >
      <View style={[styles.tileIcon, selected && styles.tileIconSelected]}>
        <MaterialCommunityIcons name={icon} size={20} color={selected ? '#FFFFFF' : colors.primary} />
      </View>
      <Text style={[styles.tileText, selected && styles.tileTextSelected]} numberOfLines={2}>
        {label}
      </Text>
      {selected && (
        <View style={styles.tileCheck}>
          <Ionicons name="checkmark" size={11} color="#FFFFFF" />
        </View>
      )}
    </Pressable>
  );
}

/** Two-way toggle (tap the picked one again to clear it). */
function GenderToggle({
  value,
  onChange,
  labels,
}: {
  value: 'male' | 'female' | null;
  onChange: (value: 'male' | 'female' | null) => void;
  labels: Record<'male' | 'female', string>;
}) {
  return (
    <View style={styles.toggle}>
      {(['male', 'female'] as const).map((g) => {
        const active = value === g;
        return (
          <Pressable
            key={g}
            onPress={() => onChange(active ? null : g)}
            style={[styles.toggleItem, active && styles.toggleItemActive]}
            accessibilityRole="radio"
            accessibilityLabel={labels[g]}
            accessibilityState={{ selected: active }}
          >
            <MaterialCommunityIcons
              name={g === 'male' ? 'gender-male' : 'gender-female'}
              size={18}
              color={active ? '#FFFFFF' : colors.primary}
            />
            <Text style={[styles.toggleText, active && styles.toggleTextActive]}>{labels[g]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Sign-up in 3 steps: account → email code → profile. */
export default function RegisterScreen() {
  const { t } = useI18n();
  const { completeSignup } = useAuth();
  const tagRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const [step, setStep] = useState<Step>(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<StringKey | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  // Step 1
  const [email, setEmail] = useState('');
  const [tag, setTag] = useState('');
  const [password, setPassword] = useState('');
  const [terms, setTerms] = useState(false);
  const [termsOpen, setTermsOpen] = useState(false);
  // Step 2
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const [signupToken, setSignupToken] = useState<string | null>(null);
  // Step 3
  const [name, setName] = useState('');
  const [birthday, setBirthday] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | null>(null);
  const [preferences, setPreferences] = useState<Preference[]>([]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  // A field's error goes away as soon as it is edited
  const clearField = (key: keyof FieldErrors) => setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));

  const goTo = (next: Step) => {
    setError(null);
    setFieldErrors({});
    setStep(next);
  };

  const back = () => {
    if (step === 1) toLogin();
    else goTo(1); // the code is single-use, so step 3 also starts over
  };

  const toLogin = () => (router.canGoBack() ? router.back() : router.replace('/login'));

  const sendCode = async () => {
    const response = await signupStart(email.trim(), tag.trim());
    setDevCode(response.dev_code);
    setCode('');
    setResendIn(RESEND_SECONDS);
  };

  const run = async (action: () => Promise<void>) => {
    setError(null);
    setSubmitting(true);
    try {
      await action();
    } finally {
      setSubmitting(false);
    }
  };

  // ---- Step 1: email, tag, password, terms → code is sent
  const submitAccount = () => {
    const errors: FieldErrors = {};
    if (!isValidEmail(email)) errors.email = 'auth.errEmailInvalid';
    if (!isValidTag(tag)) errors.tag = 'auth.errTagInvalid';
    if (password.length < 8) errors.password = 'auth.errPasswordShort';
    if (!terms) errors.terms = 'signup.errTerms';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    run(async () => {
      try {
        await sendCode();
        goTo(2);
      } catch (e) {
        const codeName = errorCode(e);
        if (codeName === 'email_taken') setFieldErrors({ email: 'auth.errEmailTaken' });
        else if (codeName === 'tag_taken') setFieldErrors({ tag: 'auth.errTagTaken' });
        else setError(authErrorKey(e));
      }
    });
  };

  // ---- Step 2: 6-digit code → signup token
  const submitCode = (value = code) => {
    if (value.length !== 6) {
      setError('signup.errCodeIncomplete');
      return;
    }
    run(async () => {
      try {
        const response = await signupVerify(email.trim(), value);
        setSignupToken(response.signup_token);
        goTo(3);
      } catch (e) {
        setError(authErrorKey(e));
        setCode('');
      }
    });
  };

  const changeCode = (value: string) => {
    setCode(value);
    if (value.length === 6 && !submitting) submitCode(value);
  };

  const resend = () =>
    run(async () => {
      try {
        await sendCode();
      } catch (e) {
        setError(authErrorKey(e));
      }
    });

  // ---- Step 3: profile → account is created and the user is signed in
  const submitProfile = () => {
    const errors: FieldErrors = {};
    if (!name.trim()) errors.name = 'auth.errNameRequired';
    const isoBirthday = birthday ? parseBirthday(birthday) : null;
    if (birthday && !isoBirthday) errors.birthday = 'signup.errBirthday';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0 || !signupToken) return;

    run(async () => {
      try {
        await completeSignup({
          signup_token: signupToken,
          tag: tag.trim(),
          password,
          name: name.trim(),
          birthday: isoBirthday,
          gender,
          preferences,
        });
        // The root layout switches to the app once signed in
      } catch (e) {
        const codeName = errorCode(e);
        if (codeName === 'invalid_signup_token' || codeName === 'tag_taken' || codeName === 'email_taken') {
          goTo(1);
        }
        setError(authErrorKey(e));
      }
    });
  };

  const togglePreference = (p: Preference) => setPreferences((list) => (list.includes(p) ? list.filter((x) => x !== p) : [...list, p]));

  const fieldError = (key: keyof FieldErrors) => (fieldErrors[key] ? t(fieldErrors[key]) : undefined);
  const stepLabels = STEP_LABELS.map((key) => t(key));
  // 3 interest tiles per row: their width comes from the measured grid width
  const [gridWidth, setGridWidth] = useState(0);
  const tileWidth = gridWidth > 0 ? Math.floor((gridWidth - TILE_GAP * 2) / 3) : 0;

  if (step === 2) {
    return (
      <AuthScreen
        photo="register"
        step={2}
        stepLabels={stepLabels}
        onBack={back}
        title={t('signup.codeTitle')}
        subtitle={t('reg.subtitle2')}
        error={error && t(error)}
        submitLabel={t('signup.next')}
        submitIcon="arrow-forward"
        submitting={submitting}
        canSubmit={code.length === 6}
        onSubmit={() => submitCode()}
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
        <CodeInput value={code} onChange={changeCode} error={error !== null} />
        {devCode && (
          <Pressable
            onPress={DEMO ? () => changeCode(devCode) : undefined}
            disabled={!DEMO || submitting}
            style={({ pressed }) => [styles.devBox, pressed && styles.pressed]}
            accessibilityRole={DEMO ? 'button' : 'text'}
          >
            <Ionicons name={DEMO ? 'sparkles' : 'construct-outline'} size={15} color={colors.warningText} />
            <Text style={styles.devText}>{DEMO ? t('reg.demoCode', { code: devCode }) : t('signup.devCode', { code: devCode })}</Text>
          </Pressable>
        )}
        <View style={styles.resendRow}>
          <Pressable onPress={resend} disabled={resendIn > 0 || submitting} hitSlop={8} style={styles.resend}>
            <Ionicons name="refresh" size={15} color={resendIn > 0 ? colors.muted : colors.primary} />
            <Text style={[styles.link, resendIn > 0 && styles.linkDisabled]}>
              {resendIn > 0 ? t('signup.resendIn', { seconds: resendIn }) : t('signup.resend')}
            </Text>
          </Pressable>
          <Text style={styles.help}>{t('reg.codeHelp')}</Text>
        </View>
      </AuthScreen>
    );
  }

  if (step === 3) {
    return (
      <AuthScreen
        photo="register"
        step={3}
        stepLabels={stepLabels}
        onBack={back}
        title={t('reg.title3')}
        subtitle={t('reg.subtitle3')}
        error={error && t(error)}
        submitLabel={t('signup.finish')}
        submitIcon="checkmark"
        submitting={submitting}
        canSubmit={name.trim().length > 0}
        onSubmit={submitProfile}
        buttonAtBottom
      >
        <TextField
          label={t('signup.fullName')}
          icon="person-outline"
          value={name}
          onChangeText={(text) => {
            setName(text);
            clearField('name');
          }}
          error={fieldError('name')}
          placeholder={t('signup.fullNamePlaceholder')}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
        />
        <TextField
          label={t('signup.birthday')}
          icon="calendar-outline"
          value={birthday}
          onChangeText={(text) => {
            setBirthday(formatBirthdayInput(text));
            clearField('birthday');
          }}
          error={fieldError('birthday')}
          placeholder={t('signup.birthdayPlaceholder')}
          keyboardType="number-pad"
          maxLength={10}
        />
        <View style={styles.group}>
          <Text style={styles.label}>{t('signup.gender')}</Text>
          <GenderToggle value={gender} onChange={setGender} labels={{ male: t('signup.male'), female: t('signup.female') }} />
        </View>
        <View style={styles.group}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>{t('signup.preferences')}</Text>
            {preferences.length > 0 && <Text style={styles.counter}>{t('reg.selected', { n: preferences.length })}</Text>}
          </View>
          <Text style={styles.hint}>{t('reg.interestsHint')}</Text>
          <View style={styles.tiles} onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}>
            {tileWidth > 0 &&
              PREFERENCES.map((p) => (
                <InterestTile
                  key={p}
                  label={t(`pref.${p}`)}
                  icon={PREFERENCE_ICONS[p]}
                  selected={preferences.includes(p)}
                  width={tileWidth}
                  onPress={() => togglePreference(p)}
                />
              ))}
          </View>
        </View>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      photo="register"
      step={1}
      stepLabels={stepLabels}
      onBack={back}
      title={t('signup.title')}
      subtitle={t('reg.subtitle1')}
      error={error && t(error)}
      submitLabel={t('signup.next')}
      submitIcon="arrow-forward"
      submitting={submitting}
      canSubmit={email.trim().length > 0 && tag.trim().length > 0 && password.length > 0 && terms}
      onSubmit={submitAccount}
      buttonAtBottom
      footer={
        <View style={styles.loginRow}>
          <Text style={styles.loginText}>{t('reg.haveAccount')}</Text>
          <Pressable onPress={toLogin} hitSlop={8} accessibilityRole="link" accessibilityLabel={t('reg.toLogin')}>
            <Text style={styles.loginLink}>{t('reg.toLogin')}</Text>
          </Pressable>
        </View>
      }
      overlay={
        <BottomSheet visible={termsOpen} title={t('signup.termsTitle')} onClose={() => setTermsOpen(false)}>
          <Text style={styles.termsBody}>{t('signup.termsText')}</Text>
          <PrimaryButton
            label="OK"
            icon="checkmark"
            style={styles.sheetButton}
            onPress={() => {
              setTerms(true);
              setTermsOpen(false);
            }}
          />
        </BottomSheet>
      }
    >
      <TextField
        label={t('auth.email')}
        icon="mail-outline"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          clearField('email');
        }}
        error={fieldError('email')}
        placeholder="example@mail.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
        onSubmitEditing={() => tagRef.current?.focus()}
      />
      <TextField
        ref={tagRef}
        label={t('signup.tag')}
        icon="at"
        value={tag}
        onChangeText={(text) => {
          setTag(text.replace(/\s/g, ''));
          clearField('tag');
        }}
        error={fieldError('tag')}
        placeholder="yournickname"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username-new"
        textContentType="username"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <TextField
        ref={passwordRef}
        label={t('signup.createPassword')}
        icon="lock-closed-outline"
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          clearField('password');
        }}
        error={fieldError('password')}
        secret
        placeholder="••••••••"
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        below={<PasswordStrength password={password} />}
      />

      <View>
        <Pressable
          onPress={() => {
            setTerms((v) => !v);
            clearField('terms');
          }}
          style={styles.termsRow}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: terms }}
        >
          <View style={[styles.checkbox, terms && styles.checkboxOn, fieldErrors.terms && styles.checkboxError]}>
            {terms && <Ionicons name="checkmark" size={15} color="#FFFFFF" />}
          </View>
          <Text style={styles.termsText}>
            {t('signup.termsPrefix')}
            <Text style={styles.termsLink} onPress={() => setTermsOpen(true)}>
              {t('signup.termsLink')}
            </Text>
            {t('signup.termsSuffix')}
          </Text>
        </Pressable>
        {fieldErrors.terms && <Text style={styles.termsError}>{t(fieldErrors.terms)}</Text>}
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.8 },
  label: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.text,
    marginLeft: 2,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  counter: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.primary },
  hint: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.muted,
    marginLeft: 2,
    marginTop: -4,
  },
  group: { gap: 10 },

  toggle: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: radius.md + 2,
    backgroundColor: '#F7FAF8',
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  toggleItem: {
    flex: 1,
    height: 42,
    borderRadius: radius.md - 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  toggleItemActive: {
    backgroundColor: colors.primaryDark,
    boxShadow: '0 2px 6px rgba(31,77,64,0.25)',
  },
  toggleText: { fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  toggleTextActive: { color: '#FFFFFF' },

  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: TILE_GAP,
    minHeight: 86,
  },
  tile: {
    minHeight: 86,
    paddingHorizontal: 4,
    paddingVertical: 10,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  tileSelected: { borderColor: colors.primary, backgroundColor: '#EEF6F2' },
  tileIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  tileIconSelected: { backgroundColor: colors.primary },
  tileText: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    lineHeight: 14,
    color: colors.text,
    textAlign: 'center',
  },
  tileTextSelected: { color: colors.primaryDark },
  tileCheck: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },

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
  resendRow: { alignItems: 'center', gap: 6 },
  resend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  link: { fontFamily: fonts.medium, fontSize: 15, color: colors.primary },
  linkDisabled: { fontFamily: fonts.regular, color: colors.muted },
  help: {
    fontFamily: fonts.regular,
    fontSize: 12.5,
    color: colors.muted,
    textAlign: 'center',
  },

  termsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.inputBorder,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  checkboxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkboxError: { borderColor: colors.error },
  termsText: {
    fontFamily: fonts.regular,
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: colors.text,
  },
  termsLink: {
    fontFamily: fonts.medium,
    color: colors.primary,
    textDecorationLine: 'underline',
  },
  termsError: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.error,
    marginTop: 6,
    marginLeft: 32,
  },
  termsBody: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.text,
  },
  sheetButton: { height: 52 },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  loginText: { fontFamily: fonts.regular, fontSize: 15, color: colors.muted },
  loginLink: { fontFamily: fonts.bold, fontSize: 15, color: colors.primary },
});
