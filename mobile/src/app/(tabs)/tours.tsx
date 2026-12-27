import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomSheet } from '../../components/BottomSheet';
import { BrandLogo } from '../../components/BrandLogo';
import { EmptyState } from '../../components/EmptyState';
import { FadeIn } from '../../components/FadeIn';
import { PlacePhoto } from '../../components/PlacePhoto';
import { PrimaryButton } from '../../components/PrimaryButton';
import { TourPhotoCard } from '../../components/TourCard';
import { CATEGORIES, categoryOf, normalize, type Category } from '../../data/categories';
import { LEVEL_ORDER, LEVELS } from '../../data/levels';
import { COMPANIES, MAX_COMPARE, TOURS, type CompanyId, type SeasonName, type Tour } from '../../data/tours';
import type { Level } from '../../data/types';
import { useI18n, type StringKey } from '../../i18n';
import { TAB_BAR_SPACE, colors, fonts, radius } from '../../theme';

type Sort = 'popular' | 'price' | 'date';
type Duration = 'any' | '1' | '2' | '4';
type Filters = {
  sort: Sort;
  duration: Duration;
  season: SeasonName | 'any';
  maxPrice: number | null;
  companies: CompanyId[];
};

const DEFAULT_FILTERS: Filters = {
  sort: 'popular',
  duration: 'any',
  season: 'any',
  maxPrice: null,
  companies: [],
};
const PRICE_STEPS = [10000, 20000, 40000, 80000];
const SEASONS: {
  key: SeasonName;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}[] = [
  { key: 'spring', icon: 'flower-outline', color: '#C2457A' },
  { key: 'summer', icon: 'sunny-outline', color: '#D98A00' },
  { key: 'autumn', icon: 'leaf-outline', color: '#C0562B' },
  { key: 'winter', icon: 'snow-outline', color: '#2E6FA8' },
];
const LEVEL_ICON: Record<Level, keyof typeof Ionicons.glyphMap> = {
  easy: 'walk-outline',
  medium: 'trending-up-outline',
  hard: 'flash-outline',
};

function matchesDuration(tour: Tour, d: Duration) {
  if (d === 'any') return true;
  if (d === '1') return tour.minDays <= 1;
  if (d === '2') return tour.maxDays >= 2 && tour.minDays <= 3;
  return tour.maxDays >= 4;
}

function activeCount(f: Filters) {
  return (
    (f.sort !== 'popular' ? 1 : 0) +
    (f.duration !== 'any' ? 1 : 0) +
    (f.season !== 'any' ? 1 : 0) +
    (f.maxPrice !== null ? 1 : 0) +
    f.companies.length
  );
}

export default function ToursScreen() {
  const { t, loc, money } = useI18n();
  const params = useLocalSearchParams<{
    category?: string;
    q?: string;
    clear?: string;
    at?: string;
    pick?: string;
  }>();
  const [query, setQuery] = useState(params.q ?? '');
  const [category, setCategory] = useState<Category>('all');
  const [level, setLevel] = useState<Level | 'all'>('all');
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [draft, setDraft] = useState<Filters>(DEFAULT_FILTERS);
  const [sheet, setSheet] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  // Home → Tours with a category or a search
  useEffect(() => {
    if (params.category && CATEGORIES.some((c) => c.key === params.category)) setCategory(params.category as Category);
  }, [params.category]);
  useEffect(() => {
    if (params.q !== undefined) setQuery(params.q);
    // `at` changes on every link from a company card, so the same company refills the search again
  }, [params.q, params.at]);
  // Compare screen's "compare other tours" sends ?clear=<time> to empty the selection.
  useEffect(() => {
    if (params.clear) setSelected([]);
  }, [params.clear]);

  // "Compare" on a tour page: that tour arrives already ticked
  useEffect(() => {
    const pick = params.pick;
    if (pick) setSelected((prev) => (prev.includes(pick) ? prev : [...prev, pick].slice(-MAX_COMPARE)));
  }, [params.pick, params.at]);

  const apply = (f: Filters, base = { query, category, level }) => {
    const q = normalize(base.query);
    const list = TOURS.filter((tour) => {
      if (base.category !== 'all' && categoryOf(tour) !== base.category) return false;
      if (base.level !== 'all' && tour.level !== base.level) return false;
      if (!matchesDuration(tour, f.duration)) return false;
      if (f.season !== 'any' && !tour.seasons.includes(f.season)) return false;
      if (f.maxPrice !== null && (tour.priceKzt === null || tour.priceKzt > f.maxPrice)) return false;
      if (f.companies.length && !tour.offers.some((o) => f.companies.includes(o.company))) return false;
      if (!q) return true;
      const haystack = normalize(
        [
          ...Object.values(tour.name),
          ...Object.values(tour.area),
          ...tour.offers.map((o) => `${o.title} ${COMPANIES[o.company]?.name ?? ''}`),
        ].join(' '),
      );
      return q.split(' ').every((word) => haystack.includes(word));
    });
    if (f.sort === 'price') list.sort((a, b) => (a.priceKzt ?? Infinity) - (b.priceKzt ?? Infinity));
    if (f.sort === 'date') list.sort((a, b) => (a.nextDate ?? '9999').localeCompare(b.nextDate ?? '9999'));
    return list;
  };

  const tours = useMemo(() => apply(filters), [query, category, level, filters]); // eslint-disable-line react-hooks/exhaustive-deps
  const draftCount = useMemo(() => apply(draft).length, [draft, query, category, level]); // eslint-disable-line react-hooks/exhaustive-deps
  const companies = useMemo(() => [...new Set(TOURS.flatMap((x) => x.offers.map((o) => o.company)))] as CompanyId[], []);
  const filterCount = activeCount(filters);

  const toggle = (id: string) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : current.length < MAX_COMPARE ? [...current, id] : current,
    );
  const canCompare = selected.length >= 2;

  const openSheet = () => {
    setDraft(filters);
    setSheet(true);
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <FlatList
        data={tours}
        keyExtractor={(tour) => tour.id}
        contentContainerStyle={[styles.list, { paddingBottom: TAB_BAR_SPACE + (selected.length ? 84 : 0) }]}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>{t('tours.title')}</Text>
              <Text style={styles.subtitle}>{t('tours.found', { count: tours.length })}</Text>
            </View>

            <View style={styles.searchRow}>
              <View style={styles.search}>
                <Ionicons name="search" size={19} color={colors.primary} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder={t('tours.search')}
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

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.catRow}>
              {CATEGORIES.map((c) => {
                const active = category === c.key;
                return (
                  <Pressable
                    key={c.key}
                    onPress={() => setCategory(c.key)}
                    style={({ pressed }) => [styles.catTile, active && styles.catTileActive, pressed && styles.pressed]}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                  >
                    <PlacePhoto id={c.photo} art={c.art} style={styles.catPhoto} shade="bottom">
                      <Text style={styles.catLabel}>{t(c.label)}</Text>
                    </PlacePhoto>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.levelRow}>
              <LevelPill label={t('tours.all')} active={level === 'all'} onPress={() => setLevel('all')} />
              {LEVEL_ORDER.map((l) => (
                <LevelPill
                  key={l}
                  label={t(LEVELS[l].labelKey)}
                  icon={LEVEL_ICON[l]}
                  color={LEVELS[l].color}
                  active={level === l}
                  onPress={() => setLevel(l)}
                />
              ))}
            </View>
          </View>
        }
        renderItem={({ item, index }) => {
          const isSelected = selected.includes(item.id);
          const disabled = !isSelected && selected.length >= MAX_COMPARE;
          return (
            <FadeIn delay={Math.min(index, 6) * 60}>
              <TourPhotoCard
                tour={item}
                topRight={
                  <Pressable
                    onPress={() => toggle(item.id)}
                    disabled={disabled}
                    hitSlop={6}
                    style={[styles.compareToggle, isSelected && styles.compareToggleOn, disabled && styles.disabled]}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isSelected, disabled }}
                    accessibilityLabel={`${t('tours.compare')}: ${loc(item.name)}`}
                  >
                    <Ionicons
                      name={isSelected ? 'checkmark-circle' : 'git-compare-outline'}
                      size={16}
                      color={isSelected ? '#FFFFFF' : colors.primaryDark}
                    />
                    <Text style={[styles.compareText, isSelected && styles.compareTextOn]}>{t('tours.compare')}</Text>
                  </Pressable>
                }
              />
            </FadeIn>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <EmptyState icon="search" title={t('tours.empty')} text="" />
            <PrimaryButton
              label={t('tours.reset')}
              variant="outline"
              onPress={() => {
                setQuery('');
                setCategory('all');
                setLevel('all');
                setFilters(DEFAULT_FILTERS);
              }}
            />
          </View>
        }
      />

      {selected.length > 0 && (
        <FadeIn style={styles.bar} distance={30}>
          <Pressable
            onPress={() => setSelected([])}
            hitSlop={8}
            style={styles.barClear}
            accessibilityRole="button"
            accessibilityLabel={t('tours.clearSelection')}
          >
            <Ionicons name="close" size={20} color="#FFFFFF" />
          </Pressable>
          <View style={styles.barText}>
            <Text style={styles.barTitle}>
              {t('tours.selected', {
                count: selected.length,
                max: MAX_COMPARE,
              })}
            </Text>
            <Text style={styles.barHint}>{t(canCompare ? 'tours.selectHint' : 'tours.selectMore')}</Text>
          </View>
          <PrimaryButton
            label={t('tours.compare')}
            variant="accent"
            disabled={!canCompare}
            style={styles.barButton}
            onPress={() =>
              router.push({
                pathname: '/compare',
                params: { ids: selected.join(',') },
              })
            }
          />
        </FadeIn>
      )}

      <BottomSheet visible={sheet} title={t('tours.filters')} onClose={() => setSheet(false)}>
        <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheetContent} showsVerticalScrollIndicator={false}>
          <SheetSection icon="swap-vertical" title={t('tours.sort')}>
            <View style={styles.tiles}>
              {(
                [
                  ['popular', 'tours.sortPopular', 'flame-outline'],
                  ['price', 'tours.sortPrice', 'pricetag-outline'],
                  ['date', 'tours.sortDate', 'calendar-outline'],
                ] as [Sort, StringKey, keyof typeof Ionicons.glyphMap][]
              ).map(([key, label, icon]) => (
                <Tile
                  key={key}
                  label={t(label)}
                  icon={icon}
                  active={draft.sort === key}
                  onPress={() => setDraft({ ...draft, sort: key })}
                />
              ))}
            </View>
          </SheetSection>

          <SheetSection icon="time-outline" title={t('tours.duration')}>
            <View style={styles.tiles}>
              {(
                [
                  ['any', 'tours.durationAny'],
                  ['1', 'tours.dur1'],
                  ['2', 'tours.dur2'],
                  ['4', 'tours.dur4'],
                ] as [Duration, StringKey][]
              ).map(([key, label]) => (
                <Tile key={key} label={t(label)} active={draft.duration === key} onPress={() => setDraft({ ...draft, duration: key })} />
              ))}
            </View>
          </SheetSection>

          <SheetSection
            icon="partly-sunny-outline"
            title={t('tours.season')}
            hint={draft.season === 'any' ? t('tours.seasonAny') : undefined}
          >
            <View style={styles.tiles}>
              {SEASONS.map((s) => (
                <Tile
                  key={s.key}
                  label={t(`season.${s.key}` as StringKey)}
                  icon={s.icon}
                  iconColor={s.color}
                  active={draft.season === s.key}
                  // Tap the chosen season again to clear it
                  onPress={() =>
                    setDraft({
                      ...draft,
                      season: draft.season === s.key ? 'any' : s.key,
                    })
                  }
                />
              ))}
            </View>
          </SheetSection>

          <SheetSection icon="wallet-outline" title={t('tours.maxPrice')}>
            <View style={styles.tiles}>
              <Tile label={t('tours.priceAny')} active={draft.maxPrice === null} onPress={() => setDraft({ ...draft, maxPrice: null })} />
              {PRICE_STEPS.map((p) => (
                <Tile
                  key={p}
                  label={`${p / 1000}\u00a0000`}
                  compact
                  caption={t('tours.upToShort')}
                  active={draft.maxPrice === p}
                  onPress={() => setDraft({ ...draft, maxPrice: p })}
                />
              ))}
            </View>
          </SheetSection>

          <SheetSection icon="business-outline" title={t('tours.company')}>
            <View style={styles.companyGrid}>
              {companies.map((id) => {
                const active = draft.companies.includes(id);
                return (
                  <Pressable
                    key={id}
                    onPress={() =>
                      setDraft({
                        ...draft,
                        companies: active ? draft.companies.filter((x) => x !== id) : [...draft.companies, id],
                      })
                    }
                    style={({ pressed }) => [styles.companyCard, active && styles.companyCardActive, pressed && styles.pressed]}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: active }}
                  >
                    <BrandLogo id={id} name={COMPANIES[id]?.name ?? id} color={COMPANIES[id]?.color} size={32} />
                    <Text style={styles.companyName} numberOfLines={1}>
                      {COMPANIES[id]?.name ?? id}
                    </Text>
                    <Ionicons
                      name={active ? 'checkmark-circle' : 'ellipse-outline'}
                      size={20}
                      color={active ? colors.primary : colors.border}
                    />
                  </Pressable>
                );
              })}
            </View>
          </SheetSection>
        </ScrollView>

        <View style={styles.sheetActions}>
          <PrimaryButton label={t('tours.reset')} variant="outline" style={styles.sheetReset} onPress={() => setDraft(DEFAULT_FILTERS)} />
          <PrimaryButton
            label={t('tours.show', { count: draftCount })}
            style={styles.sheetApply}
            onPress={() => {
              setFilters(draft);
              setSheet(false);
            }}
          />
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}

function LevelPill({
  label,
  icon,
  color,
  active,
  onPress,
}: {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  color?: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.levelPill, active && styles.levelPillActive, pressed && !active && styles.pressed]}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
    >
      {icon && <Ionicons name={icon} size={14} color={active ? '#FFFFFF' : (color ?? colors.primaryDark)} />}
      <Text style={[styles.levelText, active && styles.levelTextActive]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

function SheetSection({
  icon,
  title,
  hint,
  children,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <View style={styles.sectionIcon}>
          <Ionicons name={icon} size={16} color={colors.primaryDark} />
        </View>
        <Text style={styles.sectionTitle}>{title}</Text>
        {hint && <Text style={styles.sectionHint}>{hint}</Text>}
      </View>
      {children}
    </View>
  );
}

/** Equal-width choice tile; icon on top when given, optional small caption under the label. */
function Tile({
  label,
  caption,
  icon,
  iconColor,
  compact,
  active,
  onPress,
}: {
  label: string;
  caption?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  /** Smaller label so long numbers ("40 000") stay on one line */
  compact?: boolean;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.tile, active && styles.tileActive, pressed && styles.pressed]}
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
    >
      {icon && <Ionicons name={icon} size={20} color={active ? '#FFFFFF' : (iconColor ?? colors.primaryDark)} />}
      <Text style={[styles.tileText, compact && styles.tileTextCompact, active && styles.tileTextActive]} numberOfLines={compact ? 1 : 2}>
        {label}
      </Text>
      {caption && <Text style={[styles.tileCaption, active && styles.tileCaptionActive]}>{caption}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  list: { padding: 16 },
  header: { gap: 14, marginBottom: 16 },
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
    shadowColor: '#0F2A22',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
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
    shadowColor: '#0F2A22',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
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
  pressed: { opacity: 0.8 },
  bleed: { marginHorizontal: -16 },
  catRow: { paddingHorizontal: 16, gap: 10 },
  catTile: {
    borderRadius: 18,
    padding: 2,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  catTileActive: { borderColor: colors.accent },
  catPhoto: {
    width: 104,
    height: 72,
    borderRadius: 14,
    justifyContent: 'flex-end',
    padding: 8,
  },
  catLabel: { fontFamily: fonts.bold, fontSize: 13, color: '#FFFFFF' },
  // One segmented control instead of four bordered chips: more air around each label
  levelRow: {
    flexDirection: 'row',
    gap: 2,
    padding: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    shadowColor: '#0F2A22',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  // Each pill is as wide as its label (Russian "Средний" is longer than "Все"); spare room is shared
  levelPill: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 38,
    paddingHorizontal: 8,
    borderRadius: radius.pill,
  },
  levelPillActive: {
    backgroundColor: colors.primaryDark,
    borderColor: colors.primaryDark,
  },
  levelText: { fontFamily: fonts.medium, fontSize: 13, color: colors.text },
  levelTextActive: { color: '#FFFFFF' },
  separator: { height: 14 },
  compareToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 30,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.94)',
  },
  compareToggleOn: { backgroundColor: colors.accent },
  compareText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.primaryDark,
  },
  compareTextOn: { color: '#FFFFFF' },
  disabled: { opacity: 0.45 },
  empty: { gap: 12 },
  bar: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: TAB_BAR_SPACE - 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: radius.lg + 4,
    backgroundColor: colors.primaryDark,
    shadowColor: '#0F2A22',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  barClear: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  barText: { flex: 1 },
  barTitle: { fontFamily: fonts.bold, fontSize: 15, color: '#FFFFFF' },
  barHint: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: '#CFE3DB',
    marginTop: 2,
  },
  barButton: { minHeight: 42, paddingHorizontal: 18 },
  sheetScroll: { maxHeight: 460 },
  sheetContent: { gap: 20, paddingBottom: 8 },
  section: { gap: 10 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionIcon: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  sectionTitle: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.text,
  },
  sectionHint: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: {
    flex: 1,
    minHeight: 58,
    paddingHorizontal: 4,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  tileActive: {
    backgroundColor: colors.primaryDark,
    borderColor: colors.primaryDark,
  },
  tileText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.text,
    textAlign: 'center',
  },
  tileTextActive: { color: '#FFFFFF' },
  tileTextCompact: { fontSize: 12, letterSpacing: -0.2 },
  tileCaption: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted },
  tileCaptionActive: { color: '#CFE3DB' },
  companyGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  companyCard: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    paddingRight: 10,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  companyCardActive: {
    borderColor: colors.primary,
    backgroundColor: '#F3F8F5',
  },
  companyName: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.text,
  },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sheetActions: { flexDirection: 'row', gap: 10, paddingTop: 4 },
  sheetReset: { flex: 1 },
  sheetApply: { flex: 2 },
});
