import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '../../components/Avatar';
import { BrandLogo } from '../../components/BrandLogo';
import { FadeIn } from '../../components/FadeIn';
import { HeartButton } from '../../components/HeartButton';
import { LanguageButton } from '../../components/LanguageButton';
import { LevelChip } from '../../components/LevelChip';
import { Logo } from '../../components/Logo';
import { PlacePhoto } from '../../components/PlacePhoto';
import { CompanyStack, PriceTag } from '../../components/TourCard';
import { CATEGORIES } from '../../data/categories';
import rentals from '../../data/rentals.json';
import { COMPANIES, SOURCE_COMPANIES, TOURS, type CompanyId, type Tour } from '../../data/tours';
import { useI18n } from '../../i18n';
import { useAuth } from '../../state/auth';
import { useStore } from '../../state/store';
import { TAB_BAR_SPACE, colors, fonts, radius } from '../../theme';

type Shop = { id: string; prices: Record<string, { priceKzt: number } | undefined> };
// Shops marked closed (Yandex Maps: "permanently closed") stay in the data but are not shown
const SHOPS = (rentals.shops as unknown as (Shop & { closed?: boolean })[]).filter((s) => !s.closed);
const CHEAPEST_RENT = Math.min(
  ...SHOPS.flatMap((s) => Object.values(s.prices).map((p) => p?.priceKzt ?? Infinity)),
);
const PARTNERS = [...new Set(TOURS.flatMap((x) => x.offers.map((o) => o.company)))] as CompanyId[];

export default function HomeScreen() {
  const { t, money } = useI18n();
  const { user } = useAuth();
  const { profile, checked } = useStore();
  const name = user?.name ?? '';
  const firstName = name.split(' ')[0] || name;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: TAB_BAR_SPACE }]} showsVerticalScrollIndicator={false}>
        <View style={styles.top}>
          <Logo size={34} />
          <View style={styles.topActions}>
            <LanguageButton />
            <Pressable onPress={() => router.navigate('/(tabs)/profile')} accessibilityLabel={t('tabs.profile')}>
              <Avatar uri={profile.avatarUri} name={name} size={42} />
            </Pressable>
          </View>
        </View>

        <FadeIn>
          <Text style={styles.hello} numberOfLines={1}>
            {t('home.hello', { name: firstName })}
          </Text>
        </FadeIn>

        <FadeIn delay={60}>
          <PlacePhoto id="hero" art="peak" style={styles.hero} shade="full">
            <View style={styles.heroBadge}>
              <Ionicons name="sparkles" size={12} color="#FFFFFF" />
              <Text style={styles.heroBadgeText}>{t('home.toursCount', { tours: TOURS.length, companies: SOURCE_COMPANIES })}</Text>
            </View>
            <View style={styles.heroText}>
              <Text style={styles.heroTitle}>{t('home.heroTitle')}</Text>
              <Text style={styles.heroSub}>{t('home.heroText')}</Text>
              <Pressable
                style={({ pressed }) => [styles.heroButton, pressed && styles.pressed]}
                onPress={() => router.navigate('/(tabs)/tours')}
                accessibilityRole="button"
              >
                <Text style={styles.heroButtonText}>{t('home.heroCta')}</Text>
                <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
              </Pressable>
            </View>
          </PlacePhoto>
        </FadeIn>

        <FadeIn delay={120}>
          <Pressable
            onPress={() => router.navigate('/(tabs)/tours')}
            style={({ pressed }) => [styles.search, pressed && styles.pressed]}
            accessibilityRole="search"
          >
            <Ionicons name="search" size={19} color={colors.primary} />
            <Text style={styles.searchText}>{t('home.searchWhere')}</Text>
            <View style={styles.searchIcon}>
              <Ionicons name="options-outline" size={18} color="#FFFFFF" />
            </View>
          </Pressable>
        </FadeIn>

        <FadeIn delay={160}>
          <Text style={styles.section}>{t('home.categories')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.catRow}>
            {CATEGORIES.filter((c) => c.key !== 'all').map((c) => (
              <Pressable
                key={c.key}
                onPress={() => router.navigate({ pathname: '/(tabs)/tours', params: { category: c.key } })}
                style={({ pressed }) => [styles.cat, pressed && styles.pressed]}
                accessibilityRole="button"
              >
                <PlacePhoto id={c.photo} art={c.art} style={styles.catPhoto} />
                <Text style={styles.catLabel}>{t(c.label)}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </FadeIn>

        <FadeIn delay={200}>
          <View style={styles.sectionHead}>
            <Text style={styles.section}>{t('home.popular')}</Text>
            <Pressable onPress={() => router.navigate('/(tabs)/tours')} hitSlop={8}>
              <Text style={styles.link}>{t('home.seeAll')}</Text>
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.carouselContent}>
            {TOURS.map((tour) => (
              <FeaturedCard key={tour.id} tour={tour} />
            ))}
          </ScrollView>
        </FadeIn>

        <FadeIn delay={240}>
          <Text style={styles.section}>{t('home.prepare')}</Text>
          <View style={styles.prepRow}>
            <Pressable
              onPress={() => router.navigate('/(tabs)/equipment')}
              style={({ pressed }) => [styles.prepPress, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={t('home.rentTitle')}
            >
              <PlacePhoto id="gear-rent" art="lake" style={styles.prep} shade="full">
                <View style={styles.prepIcon}>
                  <MaterialCommunityIcons name="bag-personal" size={22} color={colors.primaryDark} />
                </View>
                <View style={styles.prepBottom}>
                  <Text style={styles.prepTitleLight}>{t('home.rentTitle')}</Text>
                  <Text style={styles.prepTextLight} numberOfLines={2}>
                    {t('home.rentText', { count: SHOPS.length, price: money(CHEAPEST_RENT) })}
                  </Text>
                </View>
                <View style={styles.prepArrow}>
                  <MaterialCommunityIcons name="arrow-right" size={16} color="#FFFFFF" />
                </View>
              </PlacePhoto>
            </Pressable>
            <Pressable
              onPress={() => router.push('/checklist')}
              style={({ pressed }) => [styles.prepPress, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={t('home.checklistTitle')}
            >
              <PlacePhoto id="gear-checklist" art="peak" style={styles.prep} shade="full">
                <View style={styles.prepIcon}>
                  <MaterialCommunityIcons name="clipboard-check-outline" size={22} color={colors.accent} />
                </View>
                <View style={styles.prepBottom}>
                  <Text style={styles.prepTitleLight}>{t('home.checklistTitle')}</Text>
                  <Text style={styles.prepTextLight} numberOfLines={2}>
                    {checked.length > 0 ? t('home.checklistPacked', { count: checked.length }) : t('home.checklistText')}
                  </Text>
                </View>
                <View style={[styles.prepArrow, styles.prepArrowAccent]}>
                  <MaterialCommunityIcons name="arrow-right" size={16} color="#FFFFFF" />
                </View>
              </PlacePhoto>
            </Pressable>
          </View>
        </FadeIn>

        <FadeIn delay={280}>
          <Text style={styles.section}>{t('home.partners')}</Text>
          <View style={styles.partners}>
            {PARTNERS.map((id) => (
              <View key={id} style={styles.partner}>
                <BrandLogo id={id} name={COMPANIES[id]?.name ?? id} color={COMPANIES[id]?.color} size={40} />
                <Text style={styles.partnerName} numberOfLines={2}>
                  {COMPANIES[id]?.name ?? id}
                </Text>
              </View>
            ))}
          </View>
        </FadeIn>
      </ScrollView>
    </SafeAreaView>
  );
}

function FeaturedCard({ tour }: { tour: Tour }) {
  const { t, loc, dayRange } = useI18n();
  return (
    <View style={styles.card}>
      <Pressable
        onPress={() => router.push(`/tour/${tour.id}`)}
        style={({ pressed }) => pressed && styles.pressed}
        accessibilityRole="button"
      >
        <PlacePhoto id={tour.id} art={tour.art} style={styles.cardImage} shade="bottom">
          <View style={styles.cardLevel}>
            <LevelChip level={tour.level} />
          </View>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {loc(tour.name)}
          </Text>
        </PlacePhoto>
        <View style={styles.cardBody}>
          <View style={styles.cardMetaRow}>
            <Ionicons name="time-outline" size={14} color={colors.muted} />
            <Text style={styles.cardDuration} numberOfLines={1}>
              {dayRange(tour.minDays, tour.maxDays)} · {t('tours.companies', { count: tour.companies })}
            </Text>
          </View>
          <View style={styles.cardBottom}>
            <CompanyStack tour={tour} size={22} />
            <PriceTag value={tour.priceKzt} />
          </View>
        </View>
      </Pressable>
      <View style={styles.cardHeart}>
        <HeartButton kind="tours" id={tour.id} size={20} light />
      </View>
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
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, gap: 18 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hello: { fontFamily: fonts.medium, fontSize: 16, color: colors.muted, marginTop: -6 },
  pressed: { opacity: 0.85 },
  hero: { height: 250, borderRadius: radius.lg + 8, justifyContent: 'space-between' },
  heroBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    margin: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(7,21,15,0.45)',
  },
  heroBadgeText: { fontFamily: fonts.medium, fontSize: 12, color: '#FFFFFF' },
  heroText: { padding: 18, gap: 6 },
  heroTitle: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 32, color: '#FFFFFF', letterSpacing: -0.6 },
  heroSub: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: '#E2EEE8' },
  heroButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 18,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  heroButtonText: { fontFamily: fonts.bold, fontSize: 15, color: '#FFFFFF' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 54,
    paddingLeft: 16,
    paddingRight: 7,
    backgroundColor: colors.card,
    borderRadius: radius.lg + 4,
    ...shadow,
    shadowOpacity: 0.06,
  },
  searchText: { fontFamily: fonts.regular, flex: 1, fontSize: 15, color: colors.placeholder },
  searchIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bleed: { marginHorizontal: -16 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  section: { fontFamily: fonts.bold, fontSize: 20, color: colors.text, letterSpacing: -0.3, marginBottom: 12 },
  link: { fontFamily: fonts.medium, fontSize: 14, color: colors.primary, marginBottom: 12 },
  catRow: { paddingHorizontal: 16, gap: 14 },
  cat: { alignItems: 'center', gap: 8 },
  catPhoto: { width: 72, height: 72, borderRadius: 24, borderWidth: 3, borderColor: '#FFFFFF' },
  catLabel: { fontFamily: fonts.medium, fontSize: 13, color: colors.text },
  carouselContent: { paddingHorizontal: 16, gap: 14, paddingBottom: 12 },
  card: { width: 250, backgroundColor: colors.card, borderRadius: radius.lg + 4, overflow: 'hidden', ...shadow },
  cardImage: { height: 168, justifyContent: 'flex-end', padding: 12 },
  cardLevel: { position: 'absolute', right: 12, top: 12 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 22, color: '#FFFFFF' },
  cardHeart: { position: 'absolute', left: 10, top: 10 },
  cardBody: { padding: 12, gap: 8 },
  cardMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  cardBottom: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 },
  cardDuration: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  prepRow: { flexDirection: 'row', gap: 12 },
  prepPress: { flex: 1, borderRadius: radius.lg + 4, ...shadow },
  prep: { flex: 1, borderRadius: radius.lg + 4, padding: 14, minHeight: 176, justifyContent: 'space-between' },
  prepBottom: { gap: 4, paddingRight: 34 },
  prepArrow: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  prepArrowAccent: { backgroundColor: colors.accent },
  prepIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  prepTitleLight: { fontFamily: fonts.bold, fontSize: 15, color: '#FFFFFF' },
  prepTextLight: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.82)' },
  partners: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: colors.card,
    borderRadius: radius.lg + 4,
    padding: 14,
    ...shadow,
    shadowOpacity: 0.05,
  },
  partner: { flex: 1, alignItems: 'center', gap: 6 },
  partnerName: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 15, color: colors.text, textAlign: 'center' },
});
