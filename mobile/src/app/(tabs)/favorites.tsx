import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomSheet } from '../../components/BottomSheet';
import { COMPANY_LIST, CompanyCard, CompanyMiniCard, type CompanyInfo } from '../../components/CompanyCard';
import { FadeIn } from '../../components/FadeIn';
import { LevelChip } from '../../components/LevelChip';
import { PlacePhoto } from '../../components/PlacePhoto';
import { PrimaryButton } from '../../components/PrimaryButton';
import { CompanyStack, PriceTag, TourPhotoCard } from '../../components/TourCard';
import { normalize } from '../../data/categories';
import { LEVEL_ORDER, LEVELS } from '../../data/levels';
import { COMPANIES, TOURS, type Tour } from '../../data/tours';
import type { Level } from '../../data/types';
import { useI18n, type StringKey } from '../../i18n';
import { useStore } from '../../state/store';
import { TAB_BAR_SPACE, colors, fonts, radius } from '../../theme';

type Tab = 'tours' | 'companies';
type TourSort = 'popular' | 'price';
type CompanySort = 'tours' | 'price';
type TourFilters = { level: Level | 'all'; sort: TourSort };
type Row = { key: string; tour: Tour; company?: undefined } | { key: string; company: CompanyInfo; tour?: undefined };
type IconName = keyof typeof Ionicons.glyphMap;

const DEFAULT_TOUR_FILTERS: TourFilters = { level: 'all', sort: 'popular' };
const DEFAULT_COMPANY_SORT: CompanySort = 'tours';
const SUGGESTED_TOURS = 8;
const LEVEL_ICON: Record<Level, IconName> = {
  easy: 'walk-outline',
  medium: 'trending-up-outline',
  hard: 'flash-outline',
};

function matches(text: string, query: string) {
  const q = normalize(query);
  if (!q) return true;
  const haystack = normalize(text);
  return q.split(' ').every((word) => haystack.includes(word));
}

function tourText(tour: Tour) {
  return [
    ...Object.values(tour.name),
    ...Object.values(tour.area),
    ...tour.offers.map((o) => `${o.title} ${COMPANIES[o.company]?.name ?? ''}`),
  ].join(' ');
}

const byPrice = (a: { priceKzt: number | null }, b: { priceKzt: number | null }) => (a.priceKzt ?? Infinity) - (b.priceKzt ?? Infinity);

/**
 * Favorites, like Kaspi: two tabs (tours / companies) with search and a filter,
 * and "You may be interested in" suggestions underneath.
 */
export default function FavoritesScreen() {
  const { t } = useI18n();
  const { favorites, favoriteCompanies } = useStore();
  const [tab, setTab] = useState<Tab>('tours');
  const [tourQuery, setTourQuery] = useState('');
  const [companyQuery, setCompanyQuery] = useState('');
  const [tourFilters, setTourFilters] = useState<TourFilters>(DEFAULT_TOUR_FILTERS);
  const [companySort, setCompanySort] = useState<CompanySort>(DEFAULT_COMPANY_SORT);
  const [sheet, setSheet] = useState(false);
  const [draftTour, setDraftTour] = useState<TourFilters>(DEFAULT_TOUR_FILTERS);
  const [draftCompany, setDraftCompany] = useState<CompanySort>(DEFAULT_COMPANY_SORT);

  const savedTours = useMemo(() => TOURS.filter((tour) => favorites.tours.includes(tour.id)), [favorites.tours]);
  const savedCompanies = useMemo(() => COMPANY_LIST.filter((c) => favoriteCompanies.includes(c.id)), [favoriteCompanies]);

  const filterTours = (f: TourFilters) => {
    const list = savedTours.filter((tour) => (f.level === 'all' || tour.level === f.level) && matches(tourText(tour), tourQuery));
    return f.sort === 'price' ? [...list].sort(byPrice) : list;
  };
  const filterCompanies = (sort: CompanySort) => {
    const list = savedCompanies.filter((c) => matches(`${c.name} ${c.site}`, companyQuery));
    return sort === 'price' ? [...list].sort(byPrice) : [...list].sort((a, b) => b.tours.length - a.tours.length);
  };

  const tours = useMemo(() => filterTours(tourFilters), [savedTours, tourQuery, tourFilters]); // eslint-disable-line react-hooks/exhaustive-deps
  const companies = useMemo(() => filterCompanies(companySort), [savedCompanies, companyQuery, companySort]); // eslint-disable-line react-hooks/exhaustive-deps
  const suggestedTours = useMemo(
    () => TOURS.filter((tour) => !favorites.tours.includes(tour.id)).slice(0, SUGGESTED_TOURS),
    [favorites.tours],
  );
  const suggestedCompanies = useMemo(() => COMPANY_LIST.filter((c) => !favoriteCompanies.includes(c.id)), [favoriteCompanies]);

  const isTours = tab === 'tours';
  const savedCount = isTours ? savedTours.length : savedCompanies.length;
  const query = isTours ? tourQuery : companyQuery;
  const setQuery = isTours ? setTourQuery : setCompanyQuery;
  const filterCount = isTours
    ? (tourFilters.level !== 'all' ? 1 : 0) + (tourFilters.sort !== 'popular' ? 1 : 0)
    : companySort !== DEFAULT_COMPANY_SORT
      ? 1
      : 0;
  const rows: Row[] = isTours
    ? tours.map((tour) => ({ key: `tour:${tour.id}`, tour }))
    : companies.map((company) => ({ key: `company:${company.id}`, company }));
  const draftCount = sheet ? (isTours ? filterTours(draftTour).length : filterCompanies(draftCompany).length) : 0;

  const openSheet = () => {
    setDraftTour(tourFilters);
    setDraftCompany(companySort);
    setSheet(true);
  };
  const resetSearch = () => {
    setQuery('');
    if (isTours) setTourFilters(DEFAULT_TOUR_FILTERS);
    else setCompanySort(DEFAULT_COMPANY_SORT);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <FadeIn style={styles.header}>
            <Text style={styles.title}>{t('fav.title')}</Text>

            <View style={styles.segment} accessibilityRole="tablist">
              <SegmentItem label={t('fav.tours')} count={savedTours.length} active={isTours} onPress={() => setTab('tours')} />
              <SegmentItem label={t('fav.companies')} count={savedCompanies.length} active={!isTours} onPress={() => setTab('companies')} />
            </View>

            {savedCount > 0 && (
              <View style={styles.searchRow}>
                <View style={styles.search}>
                  <Ionicons name="search" size={19} color={colors.primary} />
                  <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder={t(isTours ? 'fav.searchTours' : 'fav.searchCompanies')}
                    placeholderTextColor={colors.placeholder}
                    style={styles.searchInput}
                    returnKeyType="search"
                  />
                  {query.length > 0 && (
                    <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel={t('tours.clear')}>
                      <Ionicons name="close-circle" size={19} color={colors.placeholder} />
                    </Pressable>
                  )}
                </View>
                <Pressable
                  onPress={openSheet}
                  style={({ pressed }) => [styles.filterButton, filterCount > 0 && styles.filterButtonActive, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel={t('tours.filters')}
                >
                  <Ionicons name="options-outline" size={22} color={filterCount > 0 ? '#FFFFFF' : colors.primaryDark} />
                  {filterCount > 0 && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{filterCount}</Text>
                    </View>
                  )}
                </Pressable>
              </View>
            )}
          </FadeIn>
        }
        renderItem={({ item, index }) => (
          <FadeIn delay={Math.min(index, 6) * 60}>
            {item.tour ? (
              <TourPhotoCard tour={item.tour} topRight={<TourHeart id={item.tour.id} />} />
            ) : (
              <CompanyCard company={item.company} />
            )}
          </FadeIn>
        )}
        ListEmptyComponent={
          <FadeIn delay={60}>
            {savedCount === 0 ? (
              <EmptyCard
                icon={isTours ? 'heart-outline' : 'business-outline'}
                title={t(isTours ? 'fav.emptyToursTitle' : 'fav.emptyCompaniesTitle')}
                text={t(isTours ? 'fav.emptyTours' : 'fav.emptyCompanies')}
                action={
                  <PrimaryButton
                    label={t('fav.browseTours')}
                    icon="arrow-forward"
                    style={styles.emptyButton}
                    onPress={() => router.navigate('/(tabs)/tours')}
                  />
                }
              />
            ) : (
              <EmptyCard
                icon="search"
                title={t('fav.noMatch')}
                text={t('fav.noMatchText')}
                action={<PrimaryButton label={t('tours.reset')} variant="outline" style={styles.emptyButton} onPress={resetSearch} />}
              />
            )}
          </FadeIn>
        }
        ListFooterComponent={
          (isTours ? suggestedTours.length : suggestedCompanies.length) > 0 ? (
            <FadeIn delay={160} style={styles.suggest}>
              <Text style={styles.suggestTitle}>{t('fav.maybe')}</Text>
              <Text style={styles.suggestHint}>{t(isTours ? 'fav.maybeTours' : 'fav.maybeCompanies')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.carousel}>
                {isTours
                  ? suggestedTours.map((tour) => <SuggestedTour key={tour.id} tour={tour} />)
                  : suggestedCompanies.map((company) => <CompanyMiniCard key={company.id} company={company} />)}
              </ScrollView>
            </FadeIn>
          ) : undefined
        }
      />

      <BottomSheet visible={sheet} title={t('tours.filters')} onClose={() => setSheet(false)}>
        <View style={styles.sheetContent}>
          {isTours ? (
            <>
              <SheetSection title={t('filter.level')}>
                <Option
                  label={t('tours.all')}
                  icon="apps-outline"
                  active={draftTour.level === 'all'}
                  onPress={() => setDraftTour({ ...draftTour, level: 'all' })}
                />
                {LEVEL_ORDER.map((l) => (
                  <Option
                    key={l}
                    label={t(LEVELS[l].labelKey)}
                    icon={LEVEL_ICON[l]}
                    iconColor={LEVELS[l].color}
                    active={draftTour.level === l}
                    onPress={() => setDraftTour({ ...draftTour, level: l })}
                  />
                ))}
              </SheetSection>
              <SheetSection title={t('tours.sort')}>
                {(
                  [
                    ['popular', 'tours.sortPopular', 'flame-outline'],
                    ['price', 'tours.sortPrice', 'pricetag-outline'],
                  ] as [TourSort, StringKey, IconName][]
                ).map(([key, label, icon]) => (
                  <Option
                    key={key}
                    label={t(label)}
                    icon={icon}
                    active={draftTour.sort === key}
                    onPress={() => setDraftTour({ ...draftTour, sort: key })}
                  />
                ))}
              </SheetSection>
            </>
          ) : (
            <SheetSection title={t('tours.sort')}>
              {(
                [
                  ['tours', 'fav.sortTours', 'layers-outline'],
                  ['price', 'tours.sortPrice', 'pricetag-outline'],
                ] as [CompanySort, StringKey, IconName][]
              ).map(([key, label, icon]) => (
                <Option key={key} label={t(label)} icon={icon} active={draftCompany === key} onPress={() => setDraftCompany(key)} />
              ))}
            </SheetSection>
          )}
        </View>

        <View style={styles.sheetActions}>
          <PrimaryButton
            label={t('tours.reset')}
            variant="outline"
            style={styles.sheetReset}
            onPress={() => {
              setDraftTour(DEFAULT_TOUR_FILTERS);
              setDraftCompany(DEFAULT_COMPANY_SORT);
            }}
          />
          <PrimaryButton
            label={isTours ? t('tours.show', { count: draftCount }) : t('filter.show', { count: draftCount })}
            style={styles.sheetApply}
            onPress={() => {
              if (isTours) setTourFilters(draftTour);
              else setCompanySort(draftCompany);
              setSheet(false);
            }}
          />
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}

function SegmentItem({ label, count, active, onPress }: { label: string; count: number; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.segItem, active && styles.segItemActive, pressed && !active && styles.pressed]}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={`${label}, ${count}`}
    >
      <Text style={[styles.segText, active && styles.segTextActive]} numberOfLines={1}>
        {label}
      </Text>
      <View style={[styles.segCount, active && styles.segCountActive]}>
        <Text style={[styles.segCountText, active && styles.segCountTextActive]}>{count}</Text>
      </View>
    </Pressable>
  );
}

/** Heart on a tour photo, in a white bubble so it reads on any picture. */
function TourHeart({ id, size = 18 }: { id: string; size?: number }) {
  const { t } = useI18n();
  const { isFavorite, toggleFavorite } = useStore();
  const active = isFavorite('tours', id);
  return (
    <Pressable
      onPress={() => toggleFavorite('tours', id)}
      hitSlop={8}
      style={({ pressed }) => [styles.heartBubble, pressed && styles.heartPressed]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={t(active ? 'fav.remove' : 'fav.add')}
    >
      <Ionicons name={active ? 'heart' : 'heart-outline'} size={size} color={active ? colors.heart : colors.muted} />
    </Pressable>
  );
}

/** Carousel card under "You may be interested in". */
function SuggestedTour({ tour }: { tour: Tour }) {
  const { t, loc, dayRange } = useI18n();
  return (
    <View style={styles.sCard}>
      <Pressable
        onPress={() => router.push(`/tour/${tour.id}`)}
        style={({ pressed }) => pressed && styles.pressed}
        accessibilityRole="button"
      >
        <PlacePhoto id={tour.id} art={tour.art} style={styles.sPhoto} shade="bottom">
          <View style={styles.sLevel}>
            <LevelChip level={tour.level} />
          </View>
          <Text style={styles.sTitle} numberOfLines={2}>
            {loc(tour.name)}
          </Text>
        </PlacePhoto>
        {/* Days and company count share the full-width top line; logos and price sit below */}
        <View style={styles.sBody}>
          <Text style={styles.sMetaText} numberOfLines={1}>
            {dayRange(tour.minDays, tour.maxDays)} · {t('tours.companies', { count: tour.companies })}
          </Text>
          <View style={styles.sBottom}>
            <CompanyStack tour={tour} size={20} />
            <PriceTag value={tour.priceKzt} />
          </View>
        </View>
      </Pressable>
      <View style={styles.sHeart}>
        <TourHeart id={tour.id} size={17} />
      </View>
    </View>
  );
}

function EmptyCard({ icon, title, text, action }: { icon: IconName; title: string; text: string; action: ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={28} color={colors.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{text}</Text>
      {action}
    </View>
  );
}

function SheetSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.options}>{children}</View>
    </View>
  );
}

function Option({
  label,
  icon,
  iconColor,
  active,
  onPress,
}: {
  label: string;
  icon?: IconName;
  iconColor?: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.option, active && styles.optionActive]}
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
    >
      {icon && <Ionicons name={icon} size={15} color={active ? '#FFFFFF' : (iconColor ?? colors.primaryDark)} />}
      <Text style={[styles.optionText, active && styles.optionTextActive]}>{label}</Text>
    </Pressable>
  );
}

const shadow = {
  shadowColor: '#0F2A22',
  shadowOpacity: 0.06,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
} as const;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  list: { padding: 16, paddingBottom: TAB_BAR_SPACE },
  header: { gap: 14, marginBottom: 16 },
  title: {
    fontFamily: fonts.bold,
    fontSize: 30,
    color: colors.text,
    letterSpacing: -0.6,
  },
  pressed: { opacity: 0.8 },
  segment: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    ...shadow,
  },
  segItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    paddingHorizontal: 8,
    borderRadius: radius.pill,
  },
  segItemActive: { backgroundColor: colors.primaryDark },
  segText: {
    fontFamily: fonts.medium,
    fontSize: 15,
    color: colors.text,
    flexShrink: 1,
  },
  segTextActive: { color: '#FFFFFF' },
  segCount: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  segCountActive: { backgroundColor: 'rgba(255,255,255,0.2)' },
  segCountText: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.primaryDark,
  },
  segCountTextActive: { color: '#FFFFFF' },
  searchRow: { flexDirection: 'row', gap: 10 },
  search: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 50,
    paddingHorizontal: 14,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    ...shadow,
  },
  searchInput: {
    fontFamily: fonts.regular,
    flex: 1,
    fontSize: 16,
    color: colors.text,
    height: '100%',
    outlineStyle: 'none',
  } as never,
  filterButton: {
    width: 50,
    height: 50,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  filterButtonActive: { backgroundColor: colors.primaryDark },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.background,
  },
  badgeText: { fontFamily: fonts.bold, fontSize: 11, color: '#FFFFFF' },
  separator: { height: 14 },
  heartBubble: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.94)',
  },
  heartPressed: { opacity: 0.75, transform: [{ scale: 0.94 }] },
  empty: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 28,
    paddingHorizontal: 22,
    borderRadius: radius.lg + 4,
    backgroundColor: colors.card,
    ...shadow,
  },
  emptyIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.text,
    textAlign: 'center',
  },
  emptyText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
    textAlign: 'center',
  },
  emptyButton: { marginTop: 8, alignSelf: 'stretch' },
  suggest: { marginTop: 28 },
  suggestTitle: {
    fontFamily: fonts.bold,
    fontSize: 20,
    color: colors.text,
    letterSpacing: -0.3,
  },
  suggestHint: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.muted,
    marginTop: 2,
    marginBottom: 12,
  },
  bleed: { marginHorizontal: -16 },
  carousel: { paddingHorizontal: 16, gap: 12, paddingBottom: 12 },
  sCard: {
    width: 248,
    backgroundColor: colors.card,
    borderRadius: radius.lg + 4,
    overflow: 'hidden',
    ...shadow,
    shadowOpacity: 0.08,
  },
  sPhoto: { height: 136, justifyContent: 'flex-end', padding: 12 },
  sLevel: { position: 'absolute', left: 12, top: 12 },
  sHeart: { position: 'absolute', right: 10, top: 10 },
  sTitle: {
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 21,
    color: '#FFFFFF',
  },
  sBody: { padding: 12, gap: 8 },
  sBottom: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  sMetaText: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.muted,
    flexShrink: 1,
  },
  sheetContent: { gap: 18, paddingBottom: 8 },
  section: { gap: 10 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionActive: {
    backgroundColor: colors.primaryDark,
    borderColor: colors.primaryDark,
  },
  optionText: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  optionTextActive: { color: '#FFFFFF' },
  sheetActions: { flexDirection: 'row', gap: 10, paddingTop: 4 },
  sheetReset: { flex: 1 },
  sheetApply: { flex: 2 },
});
