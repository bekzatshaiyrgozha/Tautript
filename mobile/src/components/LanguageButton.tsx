import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { LANGUAGES, useI18n } from '../i18n';
import { colors, radius } from '../theme';
import { BottomSheet } from './BottomSheet';

/** Globe pill with the current language; opens a sheet to pick Қазақша / Русский / English. */
export function LanguageButton() {
  const { t, lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const current = LANGUAGES.find((l) => l.code === lang)!;

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={t('lang.title')}
      >
        <Ionicons name="globe-outline" size={18} color={colors.primaryDark} />
        <Text style={styles.pillText}>{current.label}</Text>
        <Ionicons name="chevron-down" size={14} color={colors.primaryDark} />
      </Pressable>

      <BottomSheet visible={open} title={t('lang.title')} onClose={() => setOpen(false)}>
        {LANGUAGES.map((l) => (
          <Pressable
            key={l.code}
            style={styles.option}
            onPress={() => {
              setLang(l.code);
              setOpen(false);
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected: l.code === lang }}
          >
            <Text style={styles.optionText}>{l.name}</Text>
            <Ionicons
              name={l.code === lang ? 'radio-button-on' : 'radio-button-off'}
              size={22}
              color={l.code === lang ? colors.primary : colors.border}
            />
          </Pressable>
        ))}
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    shadowColor: '#0F2A22',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  pressed: { opacity: 0.7 },
  pillText: { fontSize: 14, fontWeight: '700', color: colors.primaryDark },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
  optionText: { fontSize: 16, color: colors.text },
});
