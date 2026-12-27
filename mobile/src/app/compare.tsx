import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '../components/EmptyState';
import { FadeIn } from '../components/FadeIn';
import { LevelChip } from '../components/LevelChip';
import { PlacePhoto } from '../components/PlacePhoto';
import { PrimaryButton } from '../components/PrimaryButton';
import { CompanyStack } from '../components/TourCard';
import { LEVEL_ORDER } from '../data/levels';
import { getTour, type Tour } from '../data/tours';
import { useI18n, type StringKey } from '../i18n';
import { localizeSchedule } from '../i18n/schedule';
import { colors, fonts, radius } from '../theme';

type Row = {
  label: StringKey;
  icon: keyof typeof Ionicons.glyphMap;
  render: (tour: Tour) => ReactNode;
  /** Ids of the tours that are best on this row (shown with a badge) */
  best?: string[];
  badge?: StringKey;
};

/** Ids of the tours with the smallest score (ignores nulls); empty when all are equal. */
function bestBy(tours: Tour[], score: (t: Tour) => number | null): string[] {
  const scored = tours.map((t) => ({ id: t.id, s: score(t) })).filter((x): x is { id: string; s: number } => x.s !== null);
  if (scored.length < 2) return [];
  const min = Math.min(...scored.map((x) => x.s));
  const winners = scored.filter((x) => x.s === min).map((x) => x.id);
  return winners.length === scored.length ? [] : winners;
}

export default function CompareScreen() {
  const { t, loc, money, dayRange, shortDate, lang } = useI18n();
  const { ids } = useLocalSearchParams<{ ids?: string }>();
  const tours = (ids ?? '')
    .split(',')
    .map((id) => getTour(id))
    .filter((tour): tour is Tour => Boolean(tour));

  // A one-day hike next to a multi-day trek is not a fair comparison
  const dissimilar = tours.some((x) => x.maxDays === 1) && tours.some((x) => x.minDays > 1);

  const cheapest = bestBy(tours, (x) => x.priceKzt);
  const shortest = bestBy(tours, (x) => x.minDays);
  const easiest = bestBy(tours, (x) => LEVEL_ORDER.indexOf(x.level));
  const soonest = bestBy(tours, (x) => (x.nextDate ? Date.parse(x.nextDate) : null));
  const most = bestBy(tours, (x) => -x.offers.length);

  const rows: Row[] = [
    {
      label: 'compare.cheapest',
      icon: 'pricetag-outline',
      best: cheapest,
      badge: 'compare.cheapestBadge',
      render: (x) => <Text style={styles.value}>{x.priceKzt !== null ? money(x.priceKzt) : '—'}</Text>,
    },
    {
      label: 'tours.duration',
      icon: 'time-outline',
      best: shortest,
      badge: 'compare.shortest',
      render: (x) => <Text style={styles.value}>{dayRange(x.minDays, x.maxDays)}</Text>,
    },
    {
      label: 'tours.difficulty',
      icon: 'trending-up-outline',
      best: easiest,
      badge: 'compare.easiest',
      render: (x) => <LevelChip level={x.level} />,
    },
    {
      label: 'compare.next',
      icon: 'calendar-outline',
      best: soonest,
      badge: 'compare.soonest',
      render: (x) => (
        <Text style={styles.value}>
          {x.nextDate ? shortDate(x.nextDate) : x.schedule ? localizeSchedule(x.schedule.split(/\s[—-]\s/)[0], lang) : '—'}
        </Text>
      ),
    },
    {
      label: 'compare.offersFrom',
      icon: 'business-outline',
      best: most,
      render: (x) => (
        <View style={styles.companies}>
          <CompanyStack tour={x} size={24} />
          <Text style={styles.small}>{t('tours.companies', { count: x.companies })}</Text>
        </View>
      ),
    },
    {
      label: 'tours.season',
      icon: 'partly-sunny-outline',
      render: (x) => <Text style={styles.small}>{x.seasons.map((s) => t(`season.${s}` as StringKey)).join(', ')}</Text>,
    },
    {
      label: 'tours.location',
      icon: 'location-outline',
      render: (x) => <Text style={styles.small}>{loc(x.area)}</Text>,
    },
  ];

  // The tour that wins the most rows is the "best value" summary
  const wins = (id: string) => [cheapest, shortest, easiest, soonest].filter((b) => b.includes(id)).length;
  const winner = [...tours].sort((a, b) => wins(b.id) - wins(a.id) || (a.priceKzt ?? Infinity) - (b.priceKzt ?? Infinity))[0];
  const winnerReasons = winner
    ? (
        [
          [cheapest, 'compare.cheapestBadge'],
          [shortest, 'compare.shortest'],
          [easiest, 'compare.easiest'],
          [soonest, 'compare.soonest'],
        ] as [string[], StringKey][]
      ).filter(([b]) => b.includes(winner.id))
    : [];

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <Stack.Screen options={{ title: t('compare.title') }} />
      {tours.length < 2 ? (
        <EmptyState icon="git-compare-outline" title={t('compare.title')} text={t('compare.empty')} />
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.heads}>
            {tours.map((x, i) => (
              <FadeIn key={x.id} delay={i * 80} style={styles.flex}>
                <Pressable onPress={() => router.push(`/tour/${x.id}`)} accessibilityRole="button">
                  <PlacePhoto id={x.id} art={x.art} style={styles.headPhoto} shade="bottom">
                    {winner?.id === x.id && winnerReasons.length > 0 && (
                      <View style={styles.crown}>
                        <Ionicons name="trophy" size={11} color="#FFFFFF" />
                        <Text style={styles.crownText}>{t('compare.best')}</Text>
                      </View>
                    )}
                    <Text style={styles.headTitle} numberOfLines={3}>
                      {loc(x.name)}
                    </Text>
                  </PlacePhoto>
                </Pressable>
              </FadeIn>
            ))}
          </View>

          {dissimilar && (
            <View style={styles.warning} accessibilityRole="alert">
              <Ionicons name="warning-outline" size={20} color={colors.warningText} />
              <Text style={styles.warningText}>{t('compare.warning')}</Text>
            </View>
          )}

          <FadeIn delay={160} style={styles.table}>
            {rows.map((r, index) => (
              <View key={r.label} style={[styles.row, index > 0 && styles.rowBorder]}>
                <View style={styles.rowLabel}>
                  <Ionicons name={r.icon} size={15} color={colors.primary} />
                  <Text style={styles.rowLabelText}>{t(r.label)}</Text>
                </View>
                <View style={styles.cells}>
                  {tours.map((x) => {
                    const isBest = r.best?.includes(x.id);
                    return (
                      <View key={x.id} style={[styles.cell, isBest && styles.cellBest]}>
                        {r.render(x)}
                        {isBest && r.badge && (
                          <View style={styles.bestBadge}>
                            <Ionicons name="checkmark-circle" size={11} color="#1F7A4D" />
                            <Text style={styles.bestText}>{t(r.badge)}</Text>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            ))}
          </FadeIn>

          {winner && winnerReasons.length > 0 && (
            <FadeIn delay={240} style={styles.summary}>
              <View style={styles.summaryIcon}>
                <Ionicons name="trophy" size={22} color={colors.accent} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.summaryLabel}>{t('compare.summary')}</Text>
                <Text style={styles.summaryTitle}>{loc(winner.name)}</Text>
                <View style={styles.reasons}>
                  {winnerReasons.map(([, key]) => (
                    <View key={key} style={styles.reason}>
                      <Text style={styles.reasonText}>{t(key)}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </FadeIn>
          )}

          <View style={styles.actions}>
            {tours.map((x) => (
              <PrimaryButton
                key={x.id}
                label={`${loc(x.name)} →`}
                variant="outline"
                onPress={() => router.push(`/tour/${x.id}`)}
              />
            ))}
            <PrimaryButton label={t('compare.change')} variant="accent" onPress={() => router.back()} />
            <PrimaryButton
              label={t('compare.restart')}
              variant="outline"
              onPress={() => router.navigate({ pathname: '/tours', params: { clear: String(Date.now()) } })}
            />
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  heads: { flexDirection: 'row', gap: 10 },
  headPhoto: { height: 150, borderRadius: radius.lg, justifyContent: 'flex-end', padding: 10 },
  headTitle: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 18, color: '#FFFFFF' },
  crown: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  crownText: { fontFamily: fonts.bold, fontSize: 11, color: '#FFFFFF' },
  warning: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    backgroundColor: colors.warning,
    borderRadius: radius.md,
    padding: 12,
  },
  warningText: { fontFamily: fonts.medium, flex: 1, fontSize: 13, lineHeight: 18, color: colors.warningText },
  table: {
    backgroundColor: colors.card,
    borderRadius: radius.lg + 4,
    paddingHorizontal: 12,
    paddingVertical: 4,
    shadowColor: '#0F2A22',
    shadowOpacity: 0.07,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  row: { paddingVertical: 12, gap: 8 },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  rowLabel: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowLabelText: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.4 },
  cells: { flexDirection: 'row', gap: 8 },
  cell: { flex: 1, gap: 4, padding: 8, borderRadius: radius.md, backgroundColor: colors.background, alignItems: 'flex-start' },
  cellBest: { backgroundColor: '#E2F3E9' },
  value: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  small: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: colors.text },
  companies: { gap: 4 },
  bestBadge: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  bestText: { fontFamily: fonts.medium, fontSize: 11, color: '#1F7A4D' },
  summary: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    borderRadius: radius.lg + 4,
    backgroundColor: colors.primaryDark,
  },
  summaryIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  summaryLabel: { fontFamily: fonts.medium, fontSize: 12, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: 0.4 },
  summaryTitle: { fontFamily: fonts.bold, fontSize: 18, color: '#FFFFFF', marginTop: 2 },
  reasons: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  reason: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.16)' },
  reasonText: { fontFamily: fonts.medium, fontSize: 12, color: '#FFFFFF' },
  actions: { gap: 10 },
});
