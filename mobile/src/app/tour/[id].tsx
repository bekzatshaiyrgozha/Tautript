import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '../../components/Chip';
import { EmptyState } from '../../components/EmptyState';
import { FadeIn } from '../../components/FadeIn';
import { HeartButton } from '../../components/HeartButton';
import { PlacePhoto } from '../../components/PlacePhoto';
import { CompanyStack, PriceTag } from '../../components/TourCard';
import { LevelChip } from '../../components/LevelChip';
import { OfferCard } from '../../components/OfferCard';
import { PrimaryButton } from '../../components/PrimaryButton';
import { profileForSeasons } from '../../data/checklist';
import { getTour, upcomingDates, type Offer } from '../../data/tours';
import { useI18n, type StringKey } from '../../i18n';
import { localizeSchedule } from '../../i18n/schedule';
import { colors, radius, fonts } from '../../theme';

type Filter = 'all' | 'soon' | 'oneDay' | 'multiDay';
type Sort = 'price' | 'date';

const FILTERS: { key: Filter; label: StringKey; test: (o: Offer) => boolean }[] = [
  { key: 'all', label: 'offers.all', test: () => true },
  { key: 'soon', label: 'offers.soon', test: (o) => upcomingDates(o).length > 0 },
  { key: 'oneDay', label: 'offers.oneDay', test: (o) => o.days === 1 },
  { key: 'multiDay', label: 'offers.multiDay', test: (o) => o.days > 1 },
];

const NO_DATE = '9999-12-31';
const HERO_HEIGHT = 320;

export default function TourScreen() {
  const { t, loc, dayRange, shortDate, lang } = useI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const tour = getTour(id);
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('price');
  const insets = useSafeAreaInsets();
  // Page scroll drives the top bar: see-through over the photo, solid white with the title once scrolled past it
  const scrollY = useRef(new Animated.Value(0)).current;
  const barOpacity = scrollY.interpolate({ inputRange: [HERO_HEIGHT - 150, HERO_HEIGHT - 70], outputRange: [0, 1], extrapolate: 'clamp' });

  const offers = useMemo(() => {
    if (!tour) return [];
    const test = FILTERS.find((f) => f.key === filter)!.test;
    return tour.offers.filter(test).sort((a, b) =>
      sort === 'price'
        ? (a.priceKzt ?? Infinity) - (b.priceKzt ?? Infinity)
        : (upcomingDates(a)[0] ?? NO_DATE).localeCompare(upcomingDates(b)[0] ?? NO_DATE),
    );
  }, [tour, filter, sort]);

  if (!tour) {
    return <EmptyState icon="alert-circle-outline" title={t('tours.notFound')} text={t('common.notFound')} />;
  }

  // Only show the filters that would leave something to see
  const filters = FILTERS.filter((f) => f.key === 'all' || tour.offers.some(f.test));

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      <Animated.ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: false })}
      >
        <PlacePhoto id={tour.id} art={tour.art} style={styles.hero} shade="bottom">
          <View style={styles.heroText}>
            <View style={styles.heroChips}>
              <LevelChip level={tour.level} />
              <View style={styles.glass}>
                <Ionicons name="time-outline" size={13} color="#FFFFFF" />
                <Text style={styles.glassText}>{dayRange(tour.minDays, tour.maxDays)}</Text>
              </View>
            </View>
            <Text style={styles.title}>{loc(tour.name)}</Text>
            <View style={styles.areaRow}>
              <Ionicons name="location" size={14} color="#DDEBE3" />
              <Text style={styles.area}>{loc(tour.area)}</Text>
            </View>
          </View>
        </PlacePhoto>

        <View style={styles.body}>
          <View style={styles.summary}>
            <View style={[styles.flex, styles.summaryLeft]}>
              <CompanyStack tour={tour} size={30} />
              <Text style={styles.summaryMeta}>
                {t('tours.companies', { count: tour.companies })}
                {tour.nextDate
                  ? `\n${t('tours.nextDate', { date: shortDate(tour.nextDate) })}`
                  : tour.schedule
                    ? `\n${localizeSchedule(tour.schedule, lang)}`
                    : ''}
              </Text>
            </View>
            <PriceTag value={tour.priceKzt} />
          </View>

          <Text style={styles.description}>{loc(tour.description)}</Text>

          <View style={styles.sectionHead}>
            <Text style={styles.section}>{t('offers.title')}</Text>
            <Text style={styles.count}>{tour.offers.length}</Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll} contentContainerStyle={styles.chips}>
            {filters.map((f) => (
              <Chip key={f.key} label={t(f.label)} selected={filter === f.key} onPress={() => setFilter(f.key)} />
            ))}
          </ScrollView>

          <Pressable
            style={styles.sort}
            onPress={() => setSort(sort === 'price' ? 'date' : 'price')}
            accessibilityRole="button"
            hitSlop={6}
          >
            <Ionicons name="swap-vertical" size={16} color={colors.primary} />
            <Text style={styles.sortText}>{t(sort === 'price' ? 'offers.sortPrice' : 'offers.sortDate')}</Text>
          </Pressable>

          {offers.length > 0 ? (
            <View style={styles.offers}>
              {offers.map((offer, i) => (
                <FadeIn key={offer.id} delay={Math.min(i, 5) * 70}>
                  <OfferCard offer={offer} />
                </FadeIn>
              ))}
            </View>
          ) : (
            <Text style={styles.empty}>{t('offers.empty')}</Text>
          )}

          <View style={styles.actions}>
            <PrimaryButton
              label={t('tours.checklist')}
              variant="outline"
              style={styles.flex}
              onPress={() => router.push({ pathname: '/checklist', params: { profile: profileForSeasons(tour.seasons, tour.maxDays) } })}
            />
            <PrimaryButton
              label={t('tours.compareThis')}
              variant="outline"
              style={styles.flex}
              onPress={() => router.navigate({ pathname: '/tours', params: { pick: tour.id, at: String(Date.now()) } })}
            />
          </View>
        </View>
      </Animated.ScrollView>

      {/* Own top bar, pinned above the scrolling page. Opened from a link (no history): back goes to Home. */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <Animated.View style={[styles.topBarBg, { opacity: barOpacity }]} pointerEvents="none" />
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          style={styles.roundButton}
        >
          <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
        </Pressable>
        <Animated.Text style={[styles.topBarTitle, { opacity: barOpacity }]} numberOfLines={1}>
          {loc(tour.name)}
        </Animated.Text>
        <View style={styles.roundButton}>
          <HeartButton kind="tours" id={tour.id} size={22} light />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  roundButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(12,32,26,0.45)',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  topBarBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.card,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    shadowColor: '#0F2A22',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  topBarTitle: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.text, textAlign: 'center' },
  content: { paddingBottom: 28 },
  hero: { height: HERO_HEIGHT, justifyContent: 'flex-end' },
  summaryLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heroText: { padding: 20, paddingBottom: 30, gap: 8 },
  heroChips: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  glass: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  glassText: { fontFamily: fonts.medium, fontSize: 13, color: '#FFFFFF' },
  title: { fontFamily: fonts.bold, fontSize: 28, color: '#FFFFFF', letterSpacing: -0.5 },
  areaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  area: { fontFamily: fonts.regular, fontSize: 14, color: '#DDEBE3' },
  body: { padding: 16, gap: 14, marginTop: -18, backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 16,
    shadowColor: '#0F2A22',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  summaryPrice: { fontFamily: fonts.bold, fontSize: 24, color: colors.primaryDark },
  summaryMeta: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, marginTop: 2 },
  summaryIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  description: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 23, color: colors.text },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  section: { fontFamily: fonts.bold, fontSize: 19, color: colors.text, letterSpacing: -0.3 },
  count: {
    fontFamily: fonts.bold,
    minWidth: 26,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    color: '#FFFFFF',
    fontSize: 13,
    textAlign: 'center',
    overflow: 'hidden',
  },
  chipsScroll: { marginHorizontal: -16 },
  chips: { paddingHorizontal: 16, gap: 8 },
  sort: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  sortText: { fontFamily: fonts.medium, fontSize: 14, color: colors.primary },
  offers: { gap: 12 },
  empty: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, textAlign: 'center', paddingVertical: 16 },
  note: { flexDirection: 'row', gap: 10, backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: 12 },
  noteText: { fontFamily: fonts.regular, flex: 1, fontSize: 13, lineHeight: 18, color: colors.muted },
  actions: { flexDirection: 'row', gap: 10 },
});
