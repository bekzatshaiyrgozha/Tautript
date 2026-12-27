import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import { useI18n } from '../i18n';
import { passwordStrength } from '../state/authErrors';
import { colors, fonts } from '../theme';

const COLORS = ['', colors.error, '#D99A1E', colors.primary];
const ICONS = ['', 'shield-outline', 'shield-half-outline', 'shield-checkmark'] as const;

/** Three bars under the password field: weak (red) → medium (amber) → strong (green). */
export function PasswordStrength({ password }: { password: string }) {
  const { t } = useI18n();
  const level = passwordStrength(password);
  if (level === 0) return null;
  const color = COLORS[level];
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {[1, 2, 3].map((i) => (
          <View key={i} style={[styles.segment, i <= level && { backgroundColor: color }]} />
        ))}
      </View>
      <View style={styles.labelRow}>
        <Ionicons name={ICONS[level]} size={13} color={color} />
        <Text style={[styles.label, { color }]}>{t(`signup.strength${level}`)}</Text>
        {password.length < 8 && <Text style={styles.hint}>· {t('auth.passwordHint')}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6, paddingHorizontal: 2 },
  row: { flexDirection: 'row', gap: 6 },
  segment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  label: { fontFamily: fonts.medium, fontSize: 12 },
  hint: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
});
