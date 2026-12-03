import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { FlatList, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chip } from '../../components/Chip';
import { PrimaryButton } from '../../components/PrimaryButton';
import rentals from '../../data/rentals.json';
import { useI18n, type StringKey } from '../../i18n';
import { colors, radius } from '../../theme';

type Item = 'tent2' | 'sleepingBag' | 'mat' | 'combo2';
type Price = { priceKzt: number; from: boolean };
type Shop = {
  id: string;
  name: string;
  instagram: string | null;
  address: string | null;
  hours: string | null;
  prices: Partial<Record<Item, Price>>;
};

const ITEMS: { key: Item; label: StringKey; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'tent2', label: 'rent.tent2', icon: 'home-outline' },
  { key: 'sleepingBag', label: 'rent.sleepingBag', icon: 'bed-outline' },
  { key: 'mat', label: 'rent.mat', icon: 'reorder-three-outline' },
  { key: 'combo2', label: 'rent.combo2', icon: 'people-outline' },
];

const SHOPS = rentals.shops as Shop[];

/** Equipment rental, Kaspi-style: pick an item, see every shop's price for it (real data, see scrape_tours.py). */
export default function EquipmentScreen() {
  const { t, money, priceFrom, shortDate } = useI18n();
  const [item, setItem] = useState<Item>('tent2');

  const shops = useMemo(
    () =>
      SHOPS.filter((s) => s.prices[item]).sort((a, b) => a.prices[item]!.priceKzt - b.prices[item]!.priceKzt),
    [item],
  );
  const cheapest = shops[0]?.prices[item]?.priceKzt ?? null;
  const items = ITEMS.filter((i) => SHOPS.some((s) => s.prices[i.key]));

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FlatList
        data={shops}
        keyExtractor={(s) => s.id}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.title}>{t('equipment.title')}</Text>
            <Text style={styles.subtitle}>
              {t('rent.source', { site: rentals.source, date: rentals.sourceUpdated ? shortDate(rentals.sourceUpdated) : '—' })}
            </Text>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll} contentContainerStyle={styles.chips}>
              {items.map((i) => (
                <Chip key={i.key} label={t(i.label)} selected={item === i.key} onPress={() => setItem(i.key)} />
              ))}
            </ScrollView>

            <View style={styles.summary}>
              <View style={styles.summaryIcon}>
                <Ionicons name={ITEMS.find((i) => i.key === item)!.icon} size={24} color={colors.primaryDark} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.summaryPrice}>
                  {priceFrom(cheapest)} <Text style={styles.perDay}>{t('rent.perDay')}</Text>
                </Text>
                <Text style={styles.summaryMeta}>{t('rent.shops', { count: shops.length })}</Text>
              </View>
            </View>
          </View>
        }
        renderItem={({ item: shop }) => {
          const price = shop.prices[item]!;
          return (
            <View style={styles.card}>
              <View style={styles.head}>
                <View style={styles.logo}>
                  <Text style={styles.logoText}>{shop.name[0]}</Text>
                </View>
                <Text style={styles.name} numberOfLines={1}>
                  {shop.name}
                </Text>
                <View style={styles.priceBox}>
                  <Text style={styles.price}>{price.from ? priceFrom(price.priceKzt) : money(price.priceKzt)}</Text>
                  <Text style={styles.priceNote}>{t('rent.perDay')}</Text>
                </View>
              </View>
              {shop.address && <Line icon="location-outline" text={shop.address} />}
              {shop.hours && <Line icon="time-outline" text={shop.hours} />}
              {shop.instagram && (
                <PrimaryButton
                  label={`${t('rent.instagram')} · @${shop.instagram}`}
                  variant="outline"
                  style={styles.button}
                  onPress={() => Linking.openURL(`https://instagram.com/${shop.instagram}`)}
                />
              )}
            </View>
          );
        }}
        ListFooterComponent={
          <View style={styles.note}>
            <Ionicons name="information-circle-outline" size={20} color={colors.primaryDark} />
            <Text style={styles.noteText}>{t('rent.note')}</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

function Line({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={styles.line}>
      <Ionicons name={icon} size={15} color={colors.muted} />
      <Text style={styles.lineText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  list: { padding: 16, paddingBottom: 24 },
  header: { gap: 12, marginBottom: 14 },
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 13, color: colors.muted, marginTop: -6 },
  chipsScroll: { marginHorizontal: -16 },
  chips: { paddingHorizontal: 16, gap: 8 },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 14,
    shadowColor: '#0F2A22',
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  summaryIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  summaryPrice: { fontSize: 22, fontWeight: '800', color: colors.primaryDark },
  perDay: { fontSize: 13, fontWeight: '600', color: colors.muted },
  summaryMeta: { fontSize: 13, color: colors.muted, marginTop: 2 },
  separator: { height: 10 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 14,
    gap: 8,
    shadowColor: '#0F2A22',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  logoText: { fontSize: 17, fontWeight: '800', color: '#FFFFFF' },
  name: { flex: 1, fontSize: 16, fontWeight: '800', color: colors.text },
  priceBox: { alignItems: 'flex-end' },
  price: { fontSize: 16, fontWeight: '800', color: colors.primaryDark },
  priceNote: { fontSize: 11, color: colors.muted },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  lineText: { flex: 1, fontSize: 13, color: colors.muted },
  button: { minHeight: 40, marginTop: 4 },
  note: { flexDirection: 'row', gap: 10, backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: 12, marginTop: 14 },
  noteText: { flex: 1, fontSize: 13, lineHeight: 18, color: colors.muted },
});
