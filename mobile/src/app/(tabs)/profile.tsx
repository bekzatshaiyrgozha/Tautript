import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Constants from 'expo-constants';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback, useMemo, useState, type ComponentProps } from 'react';
import {
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import type { Preference } from '../../api/auth';
import { Avatar } from '../../components/Avatar';
import { BottomSheet } from '../../components/BottomSheet';
import { Dialog } from '../../components/Dialog';
import { LanguageDialog } from '../../components/LanguageDialog';
import { LandscapeArt } from '../../components/LandscapeArt';
import { Logo } from '../../components/Logo';
import { CHECKLIST_PROFILES, checklistFor } from '../../data/checklist';
import { CREDITS } from '../../data/credits';
import { PHOTOS } from '../../data/media';
import { TOURS, type Tour } from '../../data/tours';
import { LANGUAGES, useI18n, type StringKey } from '../../i18n';
import { useAuth } from '../../state/auth';
import { useStore } from '../../state/store';
import { colors, fonts, radius, TAB_BAR_SPACE } from '../../theme';

type Mci = ComponentProps<typeof MaterialCommunityIcons>['name'];
type Ion = ComponentProps<typeof Ionicons>['name'];
type Sheet = 'photo' | 'lang' | 'about' | 'logout' | null;

const COVER_PHOTO: ImageSourcePropType | undefined = PHOTOS.hero ?? PHOTOS.kolsai;
const COVER_HEIGHT = 190;
const AVATAR = 112;
const RING = 5;
const VERSION = Constants.expoConfig?.version ?? '0.1.0';
const TEAM = ['Zhursin Adil', 'Dilnaz Yessenkyzy', 'Aisulu Alpamys', 'Bekzat Shaiyrgozha', 'Orazova Amina'];
const MAX_CAROUSEL = 8;

/** Every item id of every checklist, so stale ticks are not counted. */
const CHECKLIST_IDS = new Set(
  CHECKLIST_PROFILES.flatMap((p) => checklistFor(p.key).flatMap((g) => g.items.map((i) => i.id))),
);

const PREF_ICONS: Record<Preference, Mci> = {
  peaks: 'image-filter-hdr',
  lakes: 'waves',
  waterfalls: 'water',
  camping: 'tent',
  climbing: 'carabiner',
  easy_walks: 'walk',
  winter: 'snowflake',
  glaciers: 'snowflake-variant',
};

const FEATURES: { icon: Mci; key: StringKey }[] = [
  { icon: 'map-marker-path', key: 'profile.featTours' },
  { icon: 'tent', key: 'profile.featGear' },
  { icon: 'clipboard-check-outline', key: 'profile.featChecklist' },
];

const tint = {
  heart: '#FDE8EB',
  green: colors.primarySoft,
  orange: '#FBE9E1',
  blue: '#E4EEFB',
  red: '#FDECEA',
};

/**
 * Web: the picker gives a blob: URL that is gone after a reload, so we keep a small
 * square JPEG (data URL) instead — it fits in localStorage and survives reloads.
 */
function toStorableUri(uri: string): Promise<string> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return Promise.resolve(uri);
  return new Promise((resolve) => {
    const img = document.createElement('img');
    img.onload = () => {
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!side || !ctx) return resolve(uri);
      const size = Math.min(360, side);
      canvas.width = size;
      canvas.height = size;
      ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
      try {
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      } catch {
        resolve(uri);
      }
    };
    img.onerror = () => resolve(uri);
    img.src = uri;
  });
}

export default function ProfileScreen() {
  const { t, lang, setLang } = useI18n();
  const { user, signOut } = useAuth();
  const { profile, favorites, checked, setAvatar } = useStore();
  const insets = useSafeAreaInsets();
  const [sheet, setSheet] = useState<Sheet>(null);
  const close = () => setSheet(null);

  // White status bar text over the photo (iOS); back to dark when leaving the tab
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS === 'web') return;
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, []),
  );

  const saved = useMemo(
    () =>
      [...favorites.tours]
        .reverse()
        .map((id) => TOURS.find((tour) => tour.id === id))
        .filter((tour): tour is Tour => !!tour),
    [favorites.tours],
  );
  const packed = useMemo(() => checked.filter((id) => CHECKLIST_IDS.has(id)).length, [checked]);
  const prefs: Preference[] = user?.preferences ?? [];
  const currentLang = LANGUAGES.find((l) => l.code === lang)!;
  const hasOwnPhoto = !!profile.avatarUri;

  const chooseFromLibrary = async () => {
    try {
      // Web needs no permission, and the file dialog must open inside the tap — so no await before it
      if (Platform.OS !== 'web') {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(t('profile.photoPermTitle'), t('profile.photoPermText'));
          return;
        }
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      const asset = result.canceled ? null : result.assets?.[0];
      if (asset) setAvatar(await toStorableUri(asset.uri));
    } catch {
      // Picker closed or failed: keep the current photo
    }
  };

  const pickPhoto = () => {
    close();
    if (Platform.OS === 'web') void chooseFromLibrary();
    // iOS can't show the picker while the sheet is still sliding away
    else setTimeout(() => void chooseFromLibrary(), 450);
  };

  const removePhoto = () => {
    close();
    setAvatar(null);
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE }} showsVerticalScrollIndicator={false}>
        {/* Cover photo */}
        <View style={[styles.cover, { height: COVER_HEIGHT + insets.top }]}>
          {COVER_PHOTO ? (
            <Image source={COVER_PHOTO} style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} resizeMode="cover" />
          ) : (
            <LandscapeArt art="lakes" style={StyleSheet.absoluteFill} />
          )}
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
              <Defs>
                <LinearGradient id="profile-cover-shade" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#0B1F18" stopOpacity={0.55} />
                  <Stop offset="0.45" stopColor="#0B1F18" stopOpacity={0.08} />
                  <Stop offset="1" stopColor="#0B1F18" stopOpacity={0.5} />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100" height="100" fill="url(#profile-cover-shade)" />
            </Svg>
          </View>
          <View style={[styles.coverBar, { paddingTop: insets.top + 14 }]}>
            <Logo size={30} light />
            <Pressable
              onPress={() => setSheet('lang')}
              style={({ pressed }) => [styles.glassPill, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={t('profile.language')}
            >
              <Ionicons name="globe-outline" size={16} color="#FFFFFF" />
              <Text style={styles.glassText}>{currentLang.label}</Text>
            </Pressable>
          </View>
        </View>

        {/* Avatar, name, tag, email */}
        <View style={styles.identity}>
          <Pressable
            onPress={() => setSheet('photo')}
            style={({ pressed }) => [styles.avatarRing, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={t('profile.photoChange')}
          >
            <Avatar uri={profile.avatarUri} name={user?.name ?? ''} size={AVATAR} />
            <View style={styles.cameraBadge}>
              <Ionicons name="camera" size={16} color="#FFFFFF" />
            </View>
          </Pressable>
          <Text style={styles.name} numberOfLines={1}>
            {user?.name}
          </Text>
          {user?.tag ? <Text style={styles.tag}>@{user.tag}</Text> : null}
          {user?.email ? (
            <View style={styles.emailRow}>
              <Ionicons name="mail-outline" size={14} color={colors.muted} />
              <Text style={styles.email} numberOfLines={1}>
                {user.email}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Stats */}
        <View style={styles.stats}>
          <StatCard
            icon="heart"
            color={colors.heart}
            bg={tint.heart}
            value={saved.length}
            label={t('profile.statSaved')}
            onPress={() => router.navigate('/(tabs)/favorites')}
          />
          <StatCard
            icon="bag-checked"
            color={colors.primary}
            bg={tint.green}
            value={packed}
            label={t('profile.statPacked')}
            onPress={() => router.push('/checklist')}
          />
          <StatCard
            icon="map-marker-path"
            color={colors.accent}
            bg={tint.orange}
            value={TOURS.length}
            label={t('profile.statTours')}
            onPress={() => router.navigate('/(tabs)/tours')}
          />
        </View>

        {/* Saved tours */}
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>{t('profile.savedTitle')}</Text>
          {saved.length > 0 && (
            <Pressable onPress={() => router.navigate('/(tabs)/favorites')} hitSlop={8} accessibilityRole="link">
              <Text style={styles.seeAll}>{t('profile.seeAll')}</Text>
            </Pressable>
          )}
        </View>
        {saved.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.carousel}
          >
            {saved.slice(0, MAX_CAROUSEL).map((tour) => (
              <SavedTourCard key={tour.id} tour={tour} />
            ))}
          </ScrollView>
        ) : (
          <View style={[styles.card, styles.empty]}>
            <View style={[styles.iconSquare, styles.emptyIcon, { backgroundColor: tint.heart }]}>
              <Ionicons name="heart-outline" size={24} color={colors.heart} />
            </View>
            <Text style={styles.emptyTitle}>{t('profile.savedEmptyTitle')}</Text>
            <Text style={styles.emptyText}>{t('profile.savedEmptyText')}</Text>
            <Pressable
              onPress={() => router.navigate('/(tabs)/tours')}
              style={({ pressed }) => [styles.cta, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Text style={styles.ctaText}>{t('profile.browseTours')}</Text>
              <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
            </Pressable>
          </View>
        )}

        {/* Interests chosen at sign-up */}
        {prefs.length > 0 && (
          <>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>{t('profile.prefsTitle')}</Text>
            </View>
            <View style={styles.prefs}>
              {prefs.map((p) => (
                <View key={p} style={styles.pref}>
                  <MaterialCommunityIcons name={PREF_ICONS[p] ?? 'hiking'} size={15} color={colors.primaryDark} />
                  <Text style={styles.prefText}>{t(`pref.${p}`)}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        {/* Settings */}
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>{t('profile.settings')}</Text>
        </View>
        <View style={[styles.card, styles.group]}>
          <SettingsRow
            icon="translate"
            color={colors.link}
            bg={tint.blue}
            label={t('profile.language')}
            value={currentLang.name}
            onPress={() => setSheet('lang')}
          />
          <SettingsRow
            icon="clipboard-check-outline"
            color={colors.primary}
            bg={tint.green}
            label={t('profile.checklist')}
            value={packed > 0 ? t('profile.checklistValue', { n: packed }) : undefined}
            onPress={() => router.push('/checklist')}
          />
          <SettingsRow
            icon="image-multiple-outline"
            color="#8A4FBF"
            bg="#F1E8FA"
            label={t('profile.credits')}
            value={String(CREDITS.length)}
            onPress={() => router.push('/credits')}
          />
          <SettingsRow
            icon="information-outline"
            color={colors.accent}
            bg={tint.orange}
            label={t('profile.about')}
            value={VERSION}
            onPress={() => setSheet('about')}
            last
          />
        </View>

        <View style={[styles.card, styles.group, styles.logoutGroup]}>
          <SettingsRow
            icon="logout"
            color={colors.error}
            bg={tint.red}
            label={t('profile.logout')}
            onPress={() => setSheet('logout')}
            danger
            last
          />
        </View>

        <Text style={styles.footer}>TauTrip · {t('profile.version', { v: VERSION })}</Text>
      </ScrollView>

      {/* Profile photo */}
      <BottomSheet visible={sheet === 'photo'} title={t('profile.photoTitle')} onClose={close}>
        <SheetOption icon="images-outline" label={t('profile.photoPick')} onPress={pickPhoto} />
        {hasOwnPhoto && <SheetOption icon="trash-outline" label={t('profile.photoRemove')} onPress={removePhoto} danger />}
        <Pressable onPress={close} style={({ pressed }) => [styles.cancel, pressed && styles.pressed]} accessibilityRole="button">
          <Text style={styles.cancelText}>{t('profile.cancel')}</Text>
        </Pressable>
      </BottomSheet>

      {/* Language */}
      <LanguageDialog visible={sheet === 'lang'} onClose={close} />

      {/* About */}
      <BottomSheet visible={sheet === 'about'} title={t('profile.about')} onClose={close}>
        <View style={styles.aboutHead}>
          {/* Same `light` variant as the cover: both share one SVG gradient id on web */}
          <Logo size={34} light />
          <View style={styles.versionPill}>
            <Text style={styles.versionText}>{t('profile.version', { v: VERSION })}</Text>
          </View>
        </View>
        <Text style={styles.aboutLead}>{t('profile.aboutLead')}</Text>
        <View style={styles.features}>
          {FEATURES.map((f) => (
            <View key={f.key} style={styles.feature}>
              <View style={[styles.iconSquare, styles.featureIcon]}>
                <MaterialCommunityIcons name={f.icon} size={18} color={colors.primary} />
              </View>
              <Text style={styles.featureText}>{t(f.key)}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.teamTitle}>{t('profile.team')}</Text>
        <View style={styles.team}>
          {TEAM.map((member) => (
            <View key={member} style={styles.member}>
              <View style={styles.memberDot}>
                <Text style={styles.memberInitials}>
                  {member
                    .split(' ')
                    .map((part) => part[0])
                    .join('')}
                </Text>
              </View>
              <Text style={styles.memberName}>{member}</Text>
            </View>
          ))}
        </View>
      </BottomSheet>

      {/* Log out */}
      <Dialog visible={sheet === 'logout'} onClose={close}>
        <View style={styles.logoutIcon}>
          <Ionicons name="log-out-outline" size={30} color={colors.error} />
        </View>
        <Text style={styles.logoutTitle}>{t('profile.logoutTitle')}</Text>
        <Text style={styles.logoutText}>{t('profile.logoutText')}</Text>
        <View style={styles.logoutButtons}>
          <Pressable onPress={close} style={({ pressed }) => [styles.logoutStay, pressed && styles.pressed]} accessibilityRole="button">
            <Text style={styles.logoutStayText}>{t('profile.cancel')}</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              close();
              void signOut();
            }}
            style={({ pressed }) => [styles.logoutGo, pressed && styles.pressed]}
            accessibilityRole="button"
          >
            <Text style={styles.logoutGoText}>{t('profile.logout')}</Text>
          </Pressable>
        </View>
      </Dialog>
    </View>
  );
}

function StatCard({
  icon,
  color,
  bg,
  value,
  label,
  onPress,
}: {
  icon: Mci;
  color: string;
  bg: string;
  value: number;
  label: string;
  onPress: () => void;
}) {
  const { num } = useI18n();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, styles.stat, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
    >
      <View style={[styles.iconSquare, { backgroundColor: bg }]}>
        <MaterialCommunityIcons name={icon} size={20} color={color} />
      </View>
      <Text style={styles.statValue}>{num(value)}</Text>
      <Text style={styles.statLabel} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

function SavedTourCard({ tour }: { tour: Tour }) {
  const { loc, priceFrom } = useI18n();
  const photo: ImageSourcePropType | undefined = PHOTOS[tour.id];
  return (
    <Pressable
      onPress={() => router.push(`/tour/${tour.id}`)}
      style={({ pressed }) => [styles.tourCard, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={loc(tour.name)}
    >
      {photo ? (
        <Image source={photo} style={styles.tourImage} resizeMode="cover" />
      ) : (
        <LandscapeArt art={tour.art} style={styles.tourImage} />
      )}
      <View style={styles.tourHeart}>
        <Ionicons name="heart" size={14} color={colors.heart} />
      </View>
      <View style={styles.tourBody}>
        <Text style={styles.tourName} numberOfLines={2}>
          {loc(tour.name)}
        </Text>
        <Text style={styles.tourPrice} numberOfLines={1}>
          {priceFrom(tour.priceKzt)}
        </Text>
      </View>
    </Pressable>
  );
}

function SettingsRow({
  icon,
  color,
  bg,
  label,
  value,
  onPress,
  danger,
  last,
}: {
  icon: Mci;
  color: string;
  bg: string;
  label: string;
  value?: string;
  onPress: () => void;
  danger?: boolean;
  last?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={[styles.iconSquare, styles.rowIcon, { backgroundColor: bg }]}>
        <MaterialCommunityIcons name={icon} size={19} color={color} />
      </View>
      <View style={[styles.rowMain, !last && styles.rowDivider]}>
        <Text style={[styles.rowLabel, danger && styles.rowLabelDanger]} numberOfLines={1}>
          {label}
        </Text>
        {value ? (
          <Text style={styles.rowValue} numberOfLines={1}>
            {value}
          </Text>
        ) : null}
        {!danger && <Ionicons name="chevron-forward" size={18} color={colors.placeholder} />}
      </View>
    </Pressable>
  );
}

function SheetOption({ icon, label, onPress, danger }: { icon: Ion; label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.option, pressed && styles.rowPressed]}
      accessibilityRole="button"
    >
      <View style={[styles.iconSquare, styles.rowIcon, { backgroundColor: danger ? tint.red : tint.green }]}>
        <Ionicons name={icon} size={19} color={danger ? colors.error : colors.primary} />
      </View>
      <Text style={[styles.optionText, danger && styles.rowLabelDanger]}>{label}</Text>
    </Pressable>
  );
}

const shadow = {
  shadowColor: '#0F2A22',
  shadowOpacity: 0.06,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  pressed: { opacity: 0.8 },

  cover: {
    overflow: 'hidden',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    backgroundColor: colors.primaryDark,
  },
  coverBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  glassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  glassText: { fontFamily: fonts.bold, fontSize: 13, color: '#FFFFFF' },

  identity: { alignItems: 'center', marginTop: -(AVATAR / 2 + RING), paddingHorizontal: 20 },
  avatarRing: {
    padding: RING,
    borderRadius: (AVATAR + RING * 2) / 2,
    backgroundColor: colors.card,
    shadowColor: '#0B1F18',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  cameraBadge: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.card,
  },
  name: { fontFamily: fonts.bold, fontSize: 24, color: colors.text, marginTop: 12 },
  tag: { fontFamily: fonts.medium, fontSize: 14, color: colors.primary, marginTop: 2 },
  emailRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, maxWidth: '100%' },
  email: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, flexShrink: 1 },

  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow,
  },
  iconSquare: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },

  stats: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginTop: 20 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 14, paddingHorizontal: 6 },
  statValue: { fontFamily: fonts.bold, fontSize: 22, color: colors.text, marginTop: 8 },
  statLabel: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 15, color: colors.muted, textAlign: 'center', marginTop: 2 },

  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginTop: 24,
    marginBottom: 10,
  },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.text },
  seeAll: { fontFamily: fonts.medium, fontSize: 14, color: colors.primary },

  carousel: { paddingHorizontal: 16, gap: 12, paddingBottom: 6 },
  tourCard: {
    width: 156,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadow,
  },
  tourImage: { width: '100%', height: 100 },
  tourHeart: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tourBody: { padding: 10, gap: 4 },
  tourName: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18, minHeight: 36, color: colors.text },
  tourPrice: { fontFamily: fonts.bold, fontSize: 13, color: colors.primaryDark },

  empty: { marginHorizontal: 16, padding: 20, alignItems: 'center' },
  emptyIcon: { width: 48, height: 48, borderRadius: 16 },
  emptyTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.text, marginTop: 12, textAlign: 'center' },
  emptyText: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.muted, marginTop: 4, textAlign: 'center' },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    height: 42,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  ctaText: { fontFamily: fonts.bold, fontSize: 14, color: '#FFFFFF' },

  prefs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16 },
  pref: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  prefText: { fontFamily: fonts.medium, fontSize: 13, color: colors.primaryDark },

  group: { marginHorizontal: 16, overflow: 'hidden' },
  logoutGroup: { marginTop: 12 },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 14 },
  rowPressed: { backgroundColor: colors.background },
  rowIcon: { width: 34, height: 34, borderRadius: 10 },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 56,
    marginLeft: 12,
    paddingRight: 14,
  },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowLabel: { flex: 1, fontFamily: fonts.medium, fontSize: 15, color: colors.text },
  rowLabelDanger: { color: colors.error },
  rowValue: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted, maxWidth: 130 },

  footer: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted, textAlign: 'center', marginTop: 20 },

  option: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderRadius: radius.md },
  optionText: { fontFamily: fonts.medium, fontSize: 16, color: colors.text },
  cancel: {
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  cancelText: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  danger: {
    flexDirection: 'row',
    gap: 8,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerText: { fontFamily: fonts.bold, fontSize: 15, color: '#FFFFFF' },
  sheetText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.muted },
  logoutIcon: {
    alignSelf: 'center',
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FDECEC',
    marginTop: 4,
  },
  logoutTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.text, textAlign: 'center' },
  logoutText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.muted, textAlign: 'center' },
  logoutButtons: { flexDirection: 'row', gap: 10, marginTop: 6 },
  logoutStay: {
    flex: 1,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  logoutStayText: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  logoutGo: { flex: 1, height: 50, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.error },
  logoutGoText: { fontFamily: fonts.bold, fontSize: 15, color: '#FFFFFF' },

  langOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
  langText: { fontFamily: fonts.regular, fontSize: 16, color: colors.text },

  aboutHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.primaryDark,
  },
  versionPill: {
    paddingHorizontal: 10,
    height: 26,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
    justifyContent: 'center',
  },
  versionText: { fontFamily: fonts.medium, fontSize: 12, color: '#FFFFFF' },
  aboutLead: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.text },
  features: { gap: 8 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  featureIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: colors.primarySoft },
  featureText: { flex: 1, fontFamily: fonts.medium, fontSize: 14, color: colors.text },
  teamTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.text, marginTop: 4 },
  team: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  member: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 4,
    paddingRight: 12,
    height: 34,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  memberDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberInitials: { fontFamily: fonts.bold, fontSize: 10, color: '#FFFFFF' },
  memberName: { fontFamily: fonts.medium, fontSize: 13, color: colors.text },
});
