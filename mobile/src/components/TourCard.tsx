import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COMPANIES, type CompanyId, type Tour } from '../data/tours';
import { useI18n } from '../i18n';
import { colors, fonts, radius } from '../theme';
import { BrandLogo } from './BrandLogo';
import { LevelChip } from './LevelChip';
import { PlacePhoto } from './PlacePhoto';

/** "бастап / 22 000 ₸" on two tidy lines, never wrapping in the middle of the number. */
export function PriceTag({ value, light = false, align = 'right' }: { value: number | null; light?: boolean; align?: 'left' | 'right' }) {
  const { t, money } = useI18n();
  const color = light ? '#FFFFFF' : colors.primaryDark;
  if (value === null) {
    return <Text style={[styles.onRequest, { color, textAlign: align }]}>{t('offers.priceOnRequest')}</Text>;
  }
  return (
    <View style={{ alignItems: align === 'right' ? 'flex-end' : 'flex-start' }}>
      <Text style={[styles.priceLabel, light && { color: 'rgba(255,255,255,0.8)' }]}>{t('tours.fromLabel')}</Text>
      <Text style={[styles.priceValue, { color }]} numberOfLines={1}>
        {money(value)}
      </Text>
    </View>
  );
}

/** Small overlapping logos of the companies that sell this tour. */
export function CompanyStack({ tour, size = 22 }: { tour: Tour; size?: number }) {
  const ids = [...new Set(tour.offers.map((o) => o.company))] as CompanyId[];
  return (
    <View style={styles.stack}>
      {ids.slice(0, 4).map((id, i) => (
        <View key={id} style={[styles.stackItem, { marginLeft: i === 0 ? 0 : -size * 0.3, zIndex: 10 - i }]}>
          <BrandLogo id={id} name={COMPANIES[id]?.name ?? id} color={COMPANIES[id]?.color} size={size} />
        </View>
      ))}
    </View>
  );
}

/** Compact row card (Favorites): photo, name, area, price. `right` is a slot for a heart or checkbox. */
export function TourCard({ tour, right }: { tour: Tour; right?: ReactNode }) {
  const { t, loc, dayRange } = useI18n();
  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => router.push(`/tour/${tour.id}`)}
        style={({ pressed }) => [styles.main, pressed && styles.pressed]}
        accessibilityRole="button"
      >
        <PlacePhoto id={tour.id} art={tour.art} style={styles.thumb} />
        <View style={styles.body}>
          <Text style={styles.title} numberOfLines={1}>
            {loc(tour.name)}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {dayRange(tour.minDays, tour.maxDays)} · {t('tours.companies', { count: tour.companies })}
          </Text>
          <View style={styles.row}>
            <LevelChip level={tour.level} />
            <View style={styles.flex} />
            <PriceTag value={tour.priceKzt} />
          </View>
        </View>
      </Pressable>
      {right}
    </View>
  );
}

/** Big photo card for the Tours list. */
export function TourPhotoCard({ tour, topRight }: { tour: Tour; topRight?: ReactNode }) {
  const { t, loc, dayRange } = useI18n();
  return (
    <View>
      <Pressable
        onPress={() => router.push(`/tour/${tour.id}`)}
        style={({ pressed }) => [styles.bigCard, pressed && styles.pressedScale]}
        accessibilityRole="button"
      >
        <PlacePhoto id={tour.id} art={tour.art} style={styles.bigPhoto} shade="bottom">
          <View style={styles.bigTop}>
            <LevelChip level={tour.level} />
          </View>
          <View style={styles.bigBottom}>
            <View style={styles.flex}>
              <Text style={styles.bigTitle} numberOfLines={2}>
                {loc(tour.name)}
              </Text>
              <View style={styles.bigArea}>
                <Ionicons name="location-sharp" size={13} color="rgba(255,255,255,0.85)" />
                <Text style={styles.bigAreaText} numberOfLines={1}>
                  {loc(tour.area)}
                </Text>
              </View>
            </View>
          </View>
        </PlacePhoto>
        <View style={styles.bigBody}>
          <View style={styles.bigMeta}>
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={15} color={colors.muted} />
              <Text style={styles.metaText}>{dayRange(tour.minDays, tour.maxDays)}</Text>
            </View>
            <View style={styles.metaItem}>
              <CompanyStack tour={tour} />
              <Text style={styles.metaText}>{t('tours.companies', { count: tour.companies })}</Text>
            </View>
          </View>
          <PriceTag value={tour.priceKzt} />
        </View>
      </Pressable>
      {/* Outside the card's Pressable: on web a button inside a button is invalid */}
      {topRight && <View style={styles.bigTopRight}>{topRight}</View>}
    </View>
  );
}

const shadow = {
  shadowColor: '#0F2A22',
  shadowOpacity: 0.08,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3,
} as const;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 10,
    ...shadow,
  },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  pressed: { opacity: 0.85 },
  pressedScale: { opacity: 0.94, transform: [{ scale: 0.99 }] },
  thumb: { width: 84, height: 84, borderRadius: 14 },
  body: { flex: 1, gap: 3 },
  title: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 4 },
  priceLabel: {
    fontFamily: fonts.regular,
    fontSize: 11,
    color: colors.muted,
    lineHeight: 13,
  },
  priceValue: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 21 },
  onRequest: { fontFamily: fonts.medium, fontSize: 12, maxWidth: 110 },
  stack: { flexDirection: 'row', alignItems: 'center' },
  stackItem: { borderRadius: 8, borderWidth: 1.5, borderColor: '#FFFFFF' },
  bigCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg + 4,
    overflow: 'hidden',
    ...shadow,
  },
  bigPhoto: { height: 178 },
  bigTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 12,
  },
  bigTopRight: { position: 'absolute', top: 12, right: 12 },
  bigBottom: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  bigTitle: {
    fontFamily: fonts.bold,
    fontSize: 21,
    lineHeight: 25,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  bigArea: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  bigAreaText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: 'rgba(255,255,255,0.88)',
    flexShrink: 1,
  },
  bigBody: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  bigMeta: { flex: 1, gap: 6 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
});
