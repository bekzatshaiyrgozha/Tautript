import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import { COMPANIES, upcomingDates, type Offer } from '../data/tours';
import { useI18n } from '../i18n';
import { localizeDuration, localizeSchedule } from '../i18n/schedule';
import { colors, radius, fonts } from '../theme';
import { BrandLogo } from './BrandLogo';
import { CompanyHeartButton } from './CompanyHeartButton';
import { PrimaryButton } from './PrimaryButton';
import { openLink } from '../openLink';

const SHOWN_DATES = 4;

/** One company's offer for a place: price, dates, meeting point and a link to its page. */
export function OfferCard({ offer }: { offer: Offer }) {
  const { t, money, shortDate, lang } = useI18n();
  const company = COMPANIES[offer.company];
  const upcoming = upcomingDates(offer);
  const group = offer.priceNote?.startsWith('group:') ? Number(offer.priceNote.slice(6)) : null;

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <BrandLogo id={offer.company} name={company.name} color={company.color} size={44} />
        <View style={styles.headText}>
          <Text style={styles.company}>{company.name}</Text>
          <Text style={styles.title} numberOfLines={2}>
            {offer.title}
          </Text>
        </View>
        <View style={styles.priceBox}>
          <View style={styles.heart}>
            <CompanyHeartButton id={offer.company} size={16} />
          </View>
          <Text style={styles.price}>{offer.priceKzt !== null ? money(offer.priceKzt) : '—'}</Text>
          <Text style={styles.priceNote}>
            {offer.priceKzt === null ? t('offers.priceOnRequest') : group ? t('offers.group', { n: group }) : t('offers.perPerson')}
          </Text>
        </View>
      </View>

      <View style={styles.tags}>
        {offer.durationLabel && (
          <View style={styles.tag}>
            <Ionicons name="time-outline" size={13} color={colors.primaryDark} />
            <Text style={styles.tagText} numberOfLines={1}>
              {localizeDuration(offer.durationLabel, lang)}
            </Text>
          </View>
        )}
        {group && (
          <View style={styles.tag}>
            <Ionicons name="person-outline" size={13} color={colors.primaryDark} />
            <Text style={styles.tagText}>{t('offers.private')}</Text>
          </View>
        )}
      </View>

      <View style={styles.dates}>
        <Ionicons name="calendar-outline" size={16} color={colors.muted} />
        {upcoming.length > 0 ? (
          <View style={styles.dateRow}>
            {upcoming.slice(0, SHOWN_DATES).map((d) => (
              <View key={d} style={styles.date}>
                <Text style={styles.dateText}>{shortDate(d)}</Text>
              </View>
            ))}
            {upcoming.length > SHOWN_DATES && <Text style={styles.more}>{t('offers.more', { count: upcoming.length - SHOWN_DATES })}</Text>}
          </View>
        ) : offer.schedule && !(group && offer.schedule.startsWith('Индивидуальный')) ? (
          <View style={styles.date}>
            <Text style={styles.dateText}>{localizeSchedule(offer.schedule, lang)}</Text>
          </View>
        ) : (
          <Text style={styles.noDates}>{t(offer.dates.length ? 'offers.noUpcoming' : 'offers.dateOnRequest')}</Text>
        )}
      </View>

      {offer.meetingPoint && (
        <View style={styles.meeting}>
          <Ionicons name="location-outline" size={16} color={colors.muted} />
          <Text style={styles.meetingText} numberOfLines={2}>
            {offer.meetingPoint}
          </Text>
        </View>
      )}

      <PrimaryButton label={`${t('tours.visit')} · ${company.site}`} style={styles.button} onPress={() => openLink(offer.url)} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg + 4,
    padding: 14,
    gap: 12,
    shadowColor: '#0F2A22',
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  logo: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  logoText: { fontFamily: fonts.bold, fontSize: 18, color: '#FFFFFF' },
  headText: { flex: 1, gap: 2 },
  company: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  title: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.muted },
  priceBox: { alignItems: 'flex-end', maxWidth: 110 },
  heart: { marginTop: -4, marginRight: -4, marginBottom: 2 },
  price: { fontFamily: fonts.bold, fontSize: 18, color: colors.primaryDark },
  priceNote: { fontFamily: fonts.regular, fontSize: 11, color: colors.muted, textAlign: 'right' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '100%',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  tagText: { fontFamily: fonts.medium, fontSize: 12, color: colors.primaryDark, flexShrink: 1 },
  dates: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dateRow: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  date: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, borderWidth: 1, borderColor: colors.border },
  dateText: { fontFamily: fonts.bold, fontSize: 12, color: colors.text },
  more: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  noDates: { fontFamily: fonts.regular, flex: 1, fontSize: 13, color: colors.muted },
  meeting: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  meetingText: { fontFamily: fonts.regular, flex: 1, fontSize: 12, lineHeight: 17, color: colors.muted },
  button: { minHeight: 44 },
  checked: { fontFamily: fonts.regular, fontSize: 11, color: colors.placeholder, textAlign: 'center', marginTop: -4 },
});
