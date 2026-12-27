import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LANGUAGES, useI18n } from '../i18n';
import { colors, radius, fonts } from '../theme';
import { Segmented } from './Segmented';

type Props = {
  /** Small version for the top bar of the entry screens */
  compact?: boolean;
  /** Frosted white version for photo backgrounds (compact only) */
  light?: boolean;
};

/** Қаз / Рус / Eng. */
export function LanguageSwitcher({ compact = false, light = false }: Props) {
  const { lang, setLang } = useI18n();

  if (!compact) {
    return (
      <Segmented options={LANGUAGES.map((l) => ({ value: l.code, label: l.label }))} value={lang} onChange={setLang} />
    );
  }

  return (
    <View style={[styles.row, light && styles.rowLight]} accessibilityRole="radiogroup">
      {LANGUAGES.map((l) => {
        const active = l.code === lang;
        return (
          <Pressable
            key={l.code}
            onPress={() => setLang(l.code)}
            hitSlop={4}
            style={[styles.item, active && (light ? styles.activeLight : styles.active)]}
            accessibilityRole="radio"
            accessibilityLabel={l.name}
            accessibilityState={{ selected: active }}
          >
            <Text style={[styles.text, light && styles.textLight, active && (light ? styles.textActiveLight : styles.textActive)]}>
              {l.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', backgroundColor: colors.background, borderRadius: radius.pill, padding: 3 },
  rowLight: { backgroundColor: 'rgba(10,26,20,0.38)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' },
  item: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  active: { backgroundColor: colors.card, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' },
  activeLight: { backgroundColor: '#FFFFFF' },
  text: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted },
  textLight: { color: 'rgba(255,255,255,0.9)' },
  textActive: { color: colors.text },
  textActiveLight: { color: colors.primaryDark },
});
