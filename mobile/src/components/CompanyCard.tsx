import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import scraped from '../data/offers.json';
import { COMPANIES, TOURS, type CompanyId, type Tour } from '../data/tours';
import { useI18n } from '../i18n';
import { colors, fonts, radius } from '../theme';
import { BrandLogo } from './BrandLogo';
import { CompanyHeartButton } from './CompanyHeartButton';
import { PlacePhoto } from './PlacePhoto';
import { PrimaryButton } from './PrimaryButton';
import { PriceTag } from './TourCard';
import { openLink } from '../openLink';

/** A tour company with the places it goes to (like a seller on Kaspi). */
export type CompanyInfo = {
  id: CompanyId;
  name: string;
  /** Domain, e.g. "mnt.kz" */
  site: string;
  /** Home page of the company's website */
  url: string;
  color: string;
  /** Places this company has a tour to, most offered first */
  tours: Tour[];
  /** Photo for its card: one of its places, a different one for each company where possible */
  cover: Tour;
  offers: number;
  /** Cheapest published price per person across its tours */
  priceKzt: number | null;
};

const SITE_URLS: Record<string, string> = Object.fromEntries(scraped.sources.map((s) => [s.id, s.site]));

/** Every company that has at least one tour, the ones with more offers first. */
const companies = (Object.keys(COMPANIES) as CompanyId[])
  .map((id) => {
    const tours = TOURS.filter((tour) => tour.offers.some((o) => o.company === id));
    const offers = tours.flatMap((tour) => tour.offers.filter((o) => o.company === id));
    const prices = offers.map((o) => o.priceKzt).filter((p): p is number => p !== null);
    const { name, site, color } = COMPANIES[id];
    return {
      id,
      name,
      site,
      url: SITE_URLS[id] ?? `https://${site}`,
      color,
      tours,
      offers: new Set(offers.map((o) => o.url)).size,
      priceKzt: prices.length ? Math.min(...prices) : null,
    };
  })
  .filter((c) => c.tours.length > 0)
  .sort((a, b) => b.offers - a.offers);

const usedCovers = new Set<string>();
export const COMPANY_LIST: CompanyInfo[] = companies.map((c) => {
  const cover = c.tours.find((tour) => !usedCovers.has(tour.id)) ?? c.tours[0];
  usedCovers.add(cover.id);
  return { ...c, cover };
});

/** Tours tab, searched by the company name (Tours search matches company names). */
export function openCompanyTours(company: CompanyInfo) {
  router.navigate({ pathname: '/tours', params: { q: company.name, at: String(Date.now()) } });
}

/** Small round photos of the places a company goes to, overlapping, with "+N". */
function PlaceStack({ tours, size = 30, max = 4 }: { tours: Tour[]; size?: number; max?: number }) {
  const extra = tours.length - max;
  return (
    <View style={styles.stack}>
      {tours.slice(0, max).map((tour, i) => (
        <View
          key={tour.id}
          style={[
            styles.stackItem,
            { width: size + 4, height: size + 4, borderRadius: (size + 4) / 2, marginLeft: i === 0 ? 0 : -size * 0.32, zIndex: 10 - i },
          ]}
        >
          <PlacePhoto id={tour.id} art={tour.art} style={{ width: size, height: size, borderRadius: size / 2 }} />
        </View>
      ))}
      {extra > 0 && (
        <View style={[styles.stackMore, { width: size + 4, height: size + 4, borderRadius: (size + 4) / 2, marginLeft: -size * 0.32 }]}>
          <Text style={styles.stackMoreText}>+{extra}</Text>
        </View>
      )}
    </View>
  );
}

/** Saved company in Favorites: logo, site, its tours, cheapest price, and buttons. */
export function CompanyCard({ company }: { company: CompanyInfo }) {
  const { t } = useI18n();
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Pressable
          onPress={() => openCompanyTours(company)}
          style={({ pressed }) => [styles.headMain, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={`${company.name}: ${t('fav.companyTours')}`}
        >
          <BrandLogo id={company.id} name={company.name} color={company.color} size={52} />
          <View style={styles.headText}>
            <Text style={styles.name} numberOfLines={1}>
              {company.name}
            </Text>
            <View style={styles.siteRow}>
              <Ionicons name="globe-outline" size={13} color={colors.muted} />
              <Text style={styles.site} numberOfLines={1}>
                {company.site}
              </Text>
            </View>
          </View>
        </Pressable>
        <CompanyHeartButton id={company.id} size={20} />
      </View>

      <View style={styles.statsRow}>
        <PlaceStack tours={company.tours} />
        <View style={styles.flex}>
          <Text style={styles.count}>{t('fav.tourCount', { count: company.tours.length })}</Text>
        </View>
        <PriceTag value={company.priceKzt} />
      </View>

      <View style={styles.actions}>
        <PrimaryButton
          label={t('fav.companyTours')}
          icon="arrow-forward"
          style={styles.mainButton}
          onPress={() => openCompanyTours(company)}
        />
        <Pressable
          onPress={() => openLink(company.url)}
          style={({ pressed }) => [styles.siteButton, pressed && styles.pressed]}
          accessibilityRole="link"
          accessibilityLabel={`${t('fav.site')}: ${company.site}`}
        >
          <Ionicons name="open-outline" size={16} color={colors.primaryDark} />
          <Text style={styles.siteButtonText}>{t('fav.site')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Narrow card for the "You may be interested in" carousel. */
export function CompanyMiniCard({ company }: { company: CompanyInfo }) {
  const { t } = useI18n();
  const { cover } = company;
  return (
    <View style={styles.mini}>
      <Pressable
        onPress={() => openCompanyTours(company)}
        style={({ pressed }) => pressed && styles.pressed}
        accessibilityRole="button"
        accessibilityLabel={`${company.name}: ${t('fav.companyTours')}`}
      >
        <PlacePhoto id={cover.id} art={cover.art} style={styles.miniCover} shade="bottom" />
        <View style={styles.miniLogo}>
          <BrandLogo id={company.id} name={company.name} color={company.color} size={44} />
        </View>
        <View style={styles.miniBody}>
          <Text style={styles.miniName} numberOfLines={1}>
            {company.name}
          </Text>
          <Text style={styles.miniMeta} numberOfLines={1}>
            {t('fav.tourCount', { count: company.tours.length })}
            {company.site !== company.name.toLowerCase() ? ` · ${company.site}` : ''}
          </Text>
          <View style={styles.miniPrice}>
            <PriceTag value={company.priceKzt} align="left" />
          </View>
        </View>
      </Pressable>
      <View style={styles.miniHeart}>
        <CompanyHeartButton id={company.id} variant="photo" />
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
  flex: { flex: 1 },
  pressed: { opacity: 0.85 },
  card: { backgroundColor: colors.card, borderRadius: radius.lg + 4, padding: 14, gap: 14, ...shadow },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  headText: { flex: 1, gap: 3 },
  name: { fontFamily: fonts.bold, fontSize: 18, color: colors.text, letterSpacing: -0.2 },
  siteRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  site: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted, flexShrink: 1 },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.background,
  },
  count: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  stack: { flexDirection: 'row', alignItems: 'center' },
  stackItem: { backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  stackMore: {
    backgroundColor: colors.primaryDark,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  stackMoreText: { fontFamily: fonts.bold, fontSize: 11, color: '#FFFFFF' },
  actions: { flexDirection: 'row', gap: 10 },
  mainButton: { flex: 1, minHeight: 44 },
  siteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  siteButtonText: { fontFamily: fonts.medium, fontSize: 14, color: colors.primaryDark },
  mini: { width: 200, backgroundColor: colors.card, borderRadius: radius.lg + 4, overflow: 'hidden', ...shadow },
  miniCover: { height: 92 },
  miniLogo: {
    position: 'absolute',
    left: 12,
    top: 66,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: '#FFFFFF',
  },
  miniHeart: { position: 'absolute', right: 10, top: 10 },
  miniBody: { paddingHorizontal: 12, paddingTop: 26, paddingBottom: 12, gap: 2 },
  miniName: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  miniMeta: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  miniPrice: { marginTop: 8 },
});
