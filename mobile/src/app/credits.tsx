import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CREDITS, type Credit } from '../data/credits';
import { GEAR_PHOTOS, PHOTOS } from '../data/media';
import { useI18n } from '../i18n';
import { colors, fonts, radius } from '../theme';
import { openLink } from '../openLink';

/** Author and licence of every photo in the app (CC BY / BY-SA need this). */
export default function CreditsScreen() {
  const { t } = useI18n();
  const groups: { title: string; items: Credit[] }[] = [
    { title: t('credits.places'), items: CREDITS.filter((c) => c.group === 'place') },
    { title: t('credits.gear'), items: CREDITS.filter((c) => c.group === 'gear') },
  ];

  return (
    <>
      <Stack.Screen options={{ title: t('profile.credits') }} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.lead}>
          <Ionicons name="images-outline" size={20} color={colors.primary} />
          <Text style={styles.leadText}>{t('credits.lead')}</Text>
        </View>

        {groups.map((group) => (
          <View key={group.title} style={styles.section}>
            <Text style={styles.sectionTitle}>
              {group.title} · {group.items.length}
            </Text>
            <View style={styles.card}>
              {group.items.map((c, i) => {
                const photo = c.group === 'place' ? PHOTOS[c.id] : GEAR_PHOTOS[c.id];
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => openLink(c.url)}
                    style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
                    accessibilityRole="link"
                    accessibilityLabel={`${c.title}, ${c.author}, ${c.license}`}
                  >
                    <View style={styles.thumb}>{photo && <Image source={photo} style={styles.thumbImage} resizeMode="cover" />}</View>
                    <View style={[styles.rowMain, i < group.items.length - 1 && styles.divider]}>
                      <View style={styles.rowText}>
                        <Text style={styles.title} numberOfLines={1}>
                          {c.title}
                        </Text>
                        <Text style={styles.author} numberOfLines={1}>
                          {c.author}
                        </Text>
                      </View>
                      <View style={styles.license}>
                        <Text style={styles.licenseText}>{c.license}</Text>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40, gap: 18 },
  lead: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
  },
  leadText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: colors.text },
  section: { gap: 8 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.text, paddingHorizontal: 4 },
  card: {
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 12, gap: 12 },
  rowPressed: { backgroundColor: colors.background },
  thumb: { width: 44, height: 44, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.border },
  thumbImage: { width: '100%', height: '100%' },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingRight: 12 },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowText: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.medium, fontSize: 13, color: colors.text },
  author: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  license: {
    paddingHorizontal: 8,
    height: 22,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
    justifyContent: 'center',
  },
  licenseText: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.primaryDark },
});
