import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LANGUAGES, useI18n } from '../i18n';
import type { Lang } from '../i18n/types';
import { colors, fonts } from '../theme';
import { Dialog } from './Dialog';

const BADGE: Record<Lang, string> = { kk: 'ҚАЗ', ru: 'РУС', en: 'ENG' };
const HELLO: Record<Lang, string> = { kk: 'Сәлеметсіз бе!', ru: 'Здравствуйте!', en: 'Hello!' };

/** Language picker shown as a centered card: Қазақша / Русский / English. */
export function LanguageDialog({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t, lang, setLang } = useI18n();
  return (
    <Dialog visible={visible} onClose={onClose}>
      <View style={styles.head}>
        <View style={styles.headIcon}>
          <Ionicons name="globe-outline" size={22} color={colors.primaryDark} />
        </View>
        <Text style={styles.title}>{t('lang.title')}</Text>
        <Pressable onPress={onClose} hitSlop={10} style={styles.close} accessibilityRole="button" accessibilityLabel={t('common.close')}>
          <Ionicons name="close" size={20} color={colors.muted} />
        </Pressable>
      </View>

      <View style={styles.options}>
        {LANGUAGES.map((l) => {
          const active = l.code === lang;
          return (
            <Pressable
              key={l.code}
              onPress={() => {
                setLang(l.code);
                onClose();
              }}
              style={({ pressed }) => [styles.option, active && styles.optionActive, pressed && styles.pressed]}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
            >
              <View style={[styles.badge, active && styles.badgeActive]}>
                <Text style={[styles.badgeText, active && styles.badgeTextActive]}>{BADGE[l.code]}</Text>
              </View>
              <View style={styles.optionText}>
                <Text style={styles.name}>{l.name}</Text>
                <Text style={styles.hello}>{HELLO[l.code]}</Text>
              </View>
              <Ionicons
                name={active ? 'checkmark-circle' : 'ellipse-outline'}
                size={24}
                color={active ? colors.primary : colors.border}
              />
            </Pressable>
          );
        })}
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 19, color: colors.text },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  options: { gap: 10 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  optionActive: { borderColor: colors.primary, backgroundColor: '#F3F8F5' },
  pressed: { opacity: 0.8 },
  badge: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  badgeActive: { backgroundColor: colors.primaryDark },
  badgeText: { fontFamily: fonts.bold, fontSize: 12, color: colors.primaryDark, letterSpacing: 0.5 },
  badgeTextActive: { color: '#FFFFFF' },
  optionText: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  hello: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
});
