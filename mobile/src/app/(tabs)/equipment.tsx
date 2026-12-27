import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useMemo, useState } from 'react';
import { FlatList, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GearIcon, hasGearIcon } from '../../components/GearIcon';
import { localizeHours } from '../../i18n/schedule';
import { BrandLogo } from '../../components/BrandLogo';
import { FadeIn } from '../../components/FadeIn';
import { GEAR_PHOTOS } from '../../data/media';
import rentals from '../../data/rentals.json';
import { useI18n, type StringKey } from '../../i18n';
import { STRINGS } from '../../i18n/strings';
import { TAB_BAR_SPACE, colors, fonts, radius } from '../../theme';
import { openLink } from '../../openLink';

type Price = { priceKzt: number; from: boolean };
type Shop = {
  id: string;
  name: string;
  instagram: string | null;
  address: string | null;
  hours: string | null;
  site?: string | null;
  prices: Record<string, Price | undefined>;
};
type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

/** Icons for known rental items; anything new in rentals.json still shows with a generic icon. */
const ITEM_ICON: Record<string, IconName> = {
  tent2: 'tent',
  tent3: 'tent',
  tent4: 'tent',
  tent: 'tent',
  sleepingBag: 'sleep',
  mat: 'rug',
  combo2: 'account-multiple',
  backpack: 'bag-personal',
  poles: 'hiking',
  trekkingPoles: 'hiking',
  crampons: 'shoe-cleat',
  burner: 'fire',
  gasBurner: 'fire',
  stove: 'fire',
  headlamp: 'flashlight',
  skis: 'ski',
  ski: 'ski',
  snowboard: 'snowboard',
  helmet: 'racing-helmet',
  jacket: 'tshirt-crew',
  boots: 'shoe-formal',
  chair: 'chair-rolling',
  hammock: 'bed',
  thermos: 'cup-water',
  gaiters: 'shoe-sneaker',
  gloves: 'hand-back-left',
  goggles: 'safety-goggles',
  microspikes: 'shoe-cleat',
  skates: 'skate',
  skiFullKit: 'ski',
  skiSet: 'ski',
  skiPants: 'snowflake',
};
const ORDER = [
  'tent2',
  'sleepingBag',
  'mat',
  'combo2',
  'trekkingPoles',
  'microspikes',
  'gaiters',
  'backpack',
  'poles',
  'crampons',
  'burner',
  'gasBurner',
  'gloves',
  'helmet',
  'goggles',
  'skiSet',
  'skiFullKit',
  'skiPants',
  'skates',
];

// Shops marked closed (Yandex Maps: "permanently closed") stay in the data but are not shown
const SHOPS = (rentals.shops as unknown as (Shop & { closed?: boolean })[]).filter((s) => !s.closed);
const ITEM_KEYS = [...new Set(SHOPS.flatMap((s) => Object.keys(s.prices).filter((k) => s.prices[k])))].sort(
  (a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99),
);

function twoGis(shop: Shop) {
  // Shops with two branches list both addresses; search 2GIS by the name and the first one
  const first = (shop.address ?? '').split(/;|,\s(?=(?:пр|ул)\.)/)[0];
  return `https://2gis.kz/almaty/search/${encodeURIComponent(`${shop.name} ${first}`.trim())}`;
}

/** Equipment rental, Kaspi-style: pick an item, see every shop's price for it, cheapest first. */
/** Soft tile colour per kind of gear: shelter green, sleep indigo, trail orange, snow blue, stove red. */
const TINTS = {
  shelter: { bg: '#E3F1EA', fg: '#2F6B55' },
  sleep: { bg: '#E8EAF8', fg: '#4A55A2' },
  trail: { bg: '#FCEBDD', fg: '#B8612A' },
  pack: { bg: '#F2ECE2', fg: '#7A5B36' },
  snow: { bg: '#E2EEF8', fg: '#2E6FA8' },
  stove: { bg: '#FBE4E1', fg: '#B5442F' },
};
const TINT_OF: Record<string, keyof typeof TINTS> = {
  tent2: 'shelter',
  combo2: 'shelter',
  sleepingBag: 'sleep',
  mat: 'sleep',
  trekkingPoles: 'trail',
  poles: 'trail',
  microspikes: 'trail',
  crampons: 'trail',
  gaiters: 'trail',
  backpack: 'pack',
  burner: 'stove',
  gasBurner: 'stove',
};
const tintOf = (key: string) => TINTS[TINT_OF[key] ?? 'snow'];

export default function EquipmentScreen() {
  const { t, lang, money } = useI18n();
  const [item, setItem] = useState<string>(ITEM_KEYS[0] ?? 'tent2');

  const label = (key: string) => {
    const k = `rent.${key}`;
    return k in STRINGS[lang] ? t(k as StringKey) : key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
  };
  const cheapestOf = (key: string) => Math.min(...SHOPS.map((s) => s.prices[key]?.priceKzt ?? Infinity));

  const shops = useMemo(
    () => SHOPS.filter((s) => s.prices[item]).sort((a, b) => a.prices[item]!.priceKzt - b.prices[item]!.priceKzt),
    [item],
  );
  const cheapest = shops[0]?.prices[item]?.priceKzt ?? null;
  const priciest = shops.at(-1)?.prices[item]?.priceKzt ?? null;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FlatList
        data={shops}
        keyExtractor={(s) => s.id}
        contentContainerStyle={[styles.list, { paddingBottom: TAB_BAR_SPACE }]}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>{t('equipment.title')}</Text>
              <Text style={styles.subtitle}>{t('equipment.subtitle')}</Text>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.items}>
              {ITEM_KEYS.map((key) => {
                const active = key === item;
                const photo = GEAR_PHOTOS[key];
                const text = (
                  <>
                    <Text style={[styles.itemLabel, active && styles.itemLabelActive]} numberOfLines={2}>
                      {label(key)}
                    </Text>
                    <Text style={[styles.itemPrice, active && styles.itemPriceActive]} numberOfLines={1}>
                      {t('tours.fromLabel')} {money(cheapestOf(key))}
                    </Text>
                  </>
                );
                return (
                  <Pressable
                    key={key}
                    onPress={() => setItem(key)}
                    style={({ pressed }) => [
                      styles.itemTile,
                      !!photo && styles.itemTilePhoto,
                      active && styles.itemTileActive,
                      pressed && styles.pressed,
                    ]}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                  >
                    {photo ? (
                      <>
                        <View style={styles.itemPhotoBox}>
                          <Image source={photo} style={styles.itemPhoto} resizeMode="cover" />
                          <View style={[styles.itemChip, { backgroundColor: tintOf(key).bg }]}>
                            <GearIcon name={key} size={16} color={tintOf(key).fg} />
                          </View>
                        </View>
                        <View style={styles.itemText}>{text}</View>
                      </>
                    ) : (
                      <>
                        <View
                          style={[
                            styles.itemIcon,
                            {
                              backgroundColor: active ? '#FFFFFF' : tintOf(key).bg,
                            },
                          ]}
                        >
                          {hasGearIcon(key) ? (
                            <GearIcon name={key} size={30} color={tintOf(key).fg} />
                          ) : (
                            <MaterialCommunityIcons name={ITEM_ICON[key] ?? 'bag-checked'} size={28} color={tintOf(key).fg} />
                          )}
                        </View>
                        {text}
                      </>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.summary}>
              <View style={[styles.summaryIcon, { backgroundColor: tintOf(item).bg }]}>
                {GEAR_PHOTOS[item] ? (
                  <Image source={GEAR_PHOTOS[item]} style={styles.summaryPhoto} resizeMode="cover" />
                ) : hasGearIcon(item) ? (
                  <GearIcon name={item} size={32} color={tintOf(item).fg} />
                ) : (
                  <MaterialCommunityIcons name={ITEM_ICON[item] ?? 'bag-checked'} size={28} color={tintOf(item).fg} />
                )}
              </View>
              <View style={styles.flex}>
                <Text style={styles.summaryLabel}>{label(item)}</Text>
                <Text style={styles.summaryPrice} numberOfLines={1}>
                  {cheapest === null
                    ? '—'
                    : priciest !== null && priciest !== cheapest
                      ? `${money(cheapest).replace(/\s*₸$/, '')} – ${money(priciest)}`
                      : money(cheapest)}
                </Text>
                <View style={styles.summaryMeta}>
                  <Text style={styles.perDay}>{t('rent.perDay')}</Text>
                  {/* Under the price, not beside it: a side badge left the Russian/English range no room */}
                  <View style={styles.shopsBadge}>
                    <Text style={styles.shopsBadgeText}>{t('rent.shops', { count: shops.length })}</Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        }
        renderItem={({ item: shop, index }) => {
          const price = shop.prices[item]!;
          const isCheapest = index === 0 && shops.length > 1;
          return (
            <FadeIn delay={Math.min(index, 6) * 50}>
              <View style={[styles.card, isCheapest && styles.cardBest]}>
                <View style={styles.head}>
                  <BrandLogo id={shop.id === 'töbe' ? 'tobe' : shop.id} name={shop.name} size={46} />
                  <View style={styles.flex}>
                    <Text style={styles.name} numberOfLines={1}>
                      {shop.name}
                    </Text>
                    {isCheapest && (
                      <View style={styles.bestBadge}>
                        <Ionicons name="flash" size={11} color="#FFFFFF" />
                        <Text style={styles.bestText}>{t('compare.cheapestBadge')}</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.priceBox}>
                    {price.from && <Text style={styles.priceFrom}>{t('tours.fromLabel')}</Text>}
                    <Text style={styles.price}>{money(price.priceKzt)}</Text>
                    <Text style={styles.priceNote}>{t('rent.perDay')}</Text>
                  </View>
                </View>
                {shop.address && <Line icon="location-outline" text={shop.address} />}
                {shop.hours && <Line icon="time-outline" text={localizeHours(shop.hours, lang)} />}
                <View style={styles.actions}>
                  {shop.address && <Action icon="map-outline" label="2GIS" onPress={() => openLink(twoGis(shop))} />}
                  {shop.instagram && (
                    <Action
                      icon="logo-instagram"
                      label={`@${shop.instagram}`}
                      onPress={() => openLink(`https://instagram.com/${shop.instagram}`)}
                    />
                  )}
                  {shop.site && (
                    <Action icon="globe-outline" label={shop.site.replace(/^https?:\/\//, '')} onPress={() => openLink(shop.site!)} />
                  )}
                </View>
              </View>
            </FadeIn>
          );
        }}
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

function Action({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.action, pressed && styles.pressed]} accessibilityRole="link">
      <Ionicons name={icon} size={15} color={colors.primaryDark} />
      <Text style={styles.actionText} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  list: { padding: 16 },
  header: { gap: 16, marginBottom: 16 },
  title: {
    fontFamily: fonts.bold,
    fontSize: 30,
    color: colors.text,
    letterSpacing: -0.6,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.muted,
    marginTop: 2,
  },
  bleed: { marginHorizontal: -16 },
  items: { paddingHorizontal: 16, gap: 10 },
  itemTile: {
    width: 116,
    padding: 12,
    gap: 6,
    borderRadius: radius.lg + 2,
    backgroundColor: colors.card,
    shadowColor: '#0F2A22',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  itemTileActive: { backgroundColor: colors.primaryDark },
  itemTilePhoto: { padding: 0, gap: 0, width: 132, overflow: 'hidden' },
  itemPhotoBox: { height: 92, backgroundColor: colors.primarySoft },
  itemPhoto: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  itemChip: {
    position: 'absolute',
    left: 8,
    top: 8,
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: { paddingHorizontal: 10, paddingTop: 8, paddingBottom: 10, gap: 4 },
  itemIcon: {
    width: 52,
    height: 52,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemLabel: {
    fontFamily: fonts.bold,
    fontSize: 13,
    lineHeight: 16,
    color: colors.text,
    minHeight: 32,
  },
  itemLabelActive: { color: '#FFFFFF' },
  itemPrice: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
  itemPriceActive: { color: 'rgba(255,255,255,0.8)' },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.lg + 4,
    padding: 14,
    shadowColor: '#0F2A22',
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  summaryIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  summaryPhoto: { width: '100%', height: '100%' },
  summaryLabel: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted },
  summaryPrice: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.primaryDark,
    marginTop: 2,
  },
  summaryMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  perDay: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  shopsBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  shopsBadgeText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.primaryDark,
  },
  separator: { height: 12 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg + 4,
    padding: 14,
    gap: 8,
    borderWidth: 1.5,
    borderColor: 'transparent',
    shadowColor: '#0F2A22',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  cardBest: { borderColor: '#9ED2B6' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  bestBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: '#1F7A4D',
  },
  bestText: { fontFamily: fonts.medium, fontSize: 11, color: '#FFFFFF' },
  priceBox: { alignItems: 'flex-end' },
  priceFrom: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
  price: { fontFamily: fonts.bold, fontSize: 18, color: colors.primaryDark },
  priceNote: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  lineText: {
    fontFamily: fonts.regular,
    flex: 1,
    fontSize: 13,
    color: colors.muted,
  },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    maxWidth: '100%',
  },
  actionText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.primaryDark,
    flexShrink: 1,
  },
});
