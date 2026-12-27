import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import {
  CHECKLIST_PROFILES,
  checklistFor,
  type ChecklistCategory,
  type ChecklistGroup,
  type ChecklistItem,
  type ChecklistProfile,
} from '../data/checklist';
import { useI18n } from '../i18n';
import { useStore } from '../state/store';
import { colors, radius, fonts } from '../theme';
import { PlacePhoto } from '../components/PlacePhoto';
import { GEAR_PHOTOS } from '../data/media';

type Filter = 'all' | ChecklistCategory;

/** Without a ?profile= link, open the checklist that fits today's season. */
function seasonalProfile(): ChecklistProfile {
  const month = new Date().getMonth(); // 0 = January
  if (month === 11 || month <= 1) return 'winter';
  if (month >= 5 && month <= 7) return 'summer';
  return 'autumn';
}

export default function ChecklistScreen() {
  const { t, loc } = useI18n();
  const { checked, toggleChecked, clearChecked } = useStore();
  const params = useLocalSearchParams<{ profile?: string }>();
  const [profile, setProfile] = useState<ChecklistProfile>(
    CHECKLIST_PROFILES.some((p) => p.key === params.profile) ? (params.profile as ChecklistProfile) : seasonalProfile(),
  );
  const [filter, setFilter] = useState<Filter>('all');
  const [hidePacked, setHidePacked] = useState(false);

  const groups = checklistFor(profile);
  const meta = CHECKLIST_PROFILES.find((p) => p.key === profile) ?? CHECKLIST_PROFILES[0];
  const ids = groups.flatMap((g) => g.items.map((i) => i.id));
  const isChecked = (id: string) => checked.includes(id);
  const done = ids.filter(isChecked).length;
  const total = ids.length;
  const left = total - done;

  // A category chip from another profile falls back to "All"
  const active: Filter = filter !== 'all' && groups.some((g) => g.id === filter) ? filter : 'all';
  const shown = active === 'all' ? groups : groups.filter((g) => g.id === active);

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <Stack.Screen options={{ title: t('checklist.title') }} />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Hike type */}
        <View style={styles.profiles} accessibilityRole="radiogroup">
          {CHECKLIST_PROFILES.map((p) => {
            const selected = p.key === profile;
            return (
              <Pressable
                key={p.key}
                onPress={() => {
                  setProfile(p.key);
                  setFilter('all');
                }}
                style={({ pressed }) => [styles.profile, selected && styles.profileSelected, pressed && !selected && styles.pressed]}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`${t(p.labelKey)}, ${t(p.captionKey)}`}
              >
                <PlacePhoto id={PROFILE_PHOTO[p.key]} art="peak" style={styles.profilePhoto} shade="full">
                  <View style={styles.profileTop}>
                    <View style={[styles.profileIcon, { backgroundColor: selected ? p.color : 'rgba(255,255,255,0.9)' }]}>
                      <MaterialCommunityIcons name={p.icon} size={18} color={selected ? '#FFFFFF' : p.color} />
                    </View>
                    {selected && (
                      <View style={styles.profileCheck}>
                        <MaterialCommunityIcons name="check-bold" size={13} color={colors.primaryDark} />
                      </View>
                    )}
                  </View>
                  <View>
                    <Text style={styles.profileLabel} numberOfLines={1}>
                      {t(p.labelKey)}
                    </Text>
                    <Text style={styles.profileCaption} numberOfLines={1}>
                      {t(p.captionKey)}
                    </Text>
                  </View>
                </PlacePhoto>
              </Pressable>
            );
          })}
        </View>

        {/* Progress */}
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <ProgressRing value={total ? done / total : 0} />
            <View style={styles.heroText}>
              <Text style={styles.heroTitle}>{t('checklist.headerTitle')}</Text>
              <Text style={styles.heroCount}>{t('checklist.progress', { done, total })}</Text>
              <Text style={styles.heroSub}>{left === 0 ? t('checklist.allPacked') : t('checklist.left', { n: left })}</Text>
            </View>
          </View>
          <View style={styles.tip}>
            <MaterialCommunityIcons name="lightbulb-on-outline" size={18} color="#F4C95D" />
            <Text style={styles.tipText}>{t(meta.tipKey)}</Text>
          </View>
        </View>

        {/* Category filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filters}
        >
          <FilterChip
            label={t('checklist.all')}
            icon="format-list-checks"
            color={colors.primary}
            selected={active === 'all'}
            onPress={() => setFilter('all')}
          />
          {groups.map((g) => (
            <FilterChip
              key={g.id}
              label={t(g.shortKey)}
              icon={g.icon}
              color={g.color}
              selected={active === g.id}
              onPress={() => setFilter(g.id)}
            />
          ))}
        </ScrollView>

        <View style={styles.listHead}>
          <Text style={styles.listTitle}>{t('checklist.listTitle')}</Text>
          <Pressable
            onPress={() => setHidePacked((v) => !v)}
            style={styles.toggle}
            hitSlop={8}
            accessibilityRole="switch"
            accessibilityState={{ checked: hidePacked }}
          >
            <Text style={styles.toggleLabel}>{t('checklist.hidePacked')}</Text>
            <View style={[styles.track, hidePacked && styles.trackOn]}>
              <View style={[styles.thumb, hidePacked && styles.thumbOn]} />
            </View>
          </Pressable>
        </View>

        {shown.map((group) => (
          <GroupCard
            key={group.id}
            group={group}
            isChecked={isChecked}
            hidePacked={hidePacked}
            onToggle={toggleChecked}
            title={t(group.titleKey)}
            mustLabel={t('checklist.must')}
            doneLabel={t('checklist.groupDone')}
            loc={loc}
          />
        ))}

        <Pressable
          onPress={() => clearChecked(ids)}
          disabled={done === 0}
          style={({ pressed }) => [styles.reset, done === 0 && styles.resetDisabled, pressed && styles.pressed]}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityState={{ disabled: done === 0 }}
        >
          <MaterialCommunityIcons name="restore" size={17} color={colors.muted} />
          <Text style={styles.resetText}>{t('checklist.reset')}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function GroupCard({
  group,
  isChecked,
  hidePacked,
  onToggle,
  title,
  mustLabel,
  doneLabel,
  loc,
}: {
  group: ChecklistGroup;
  isChecked: (id: string) => boolean;
  hidePacked: boolean;
  onToggle: (id: string) => void;
  title: string;
  mustLabel: string;
  doneLabel: string;
  loc: (value: ChecklistItem['label']) => string;
}) {
  const done = group.items.filter((i) => isChecked(i.id)).length;
  const complete = done === group.items.length;
  const items = hidePacked ? group.items.filter((i) => !isChecked(i.id)) : group.items;

  return (
    <View style={styles.group}>
      <View style={styles.groupHead}>
        {GEAR_PHOTOS[`cat-${group.id}`] ? (
          <View style={styles.badgePhotoBox}>
            <Image source={GEAR_PHOTOS[`cat-${group.id}`]} style={styles.badgePhoto} resizeMode="cover" />
            <View style={[styles.badgeMini, { backgroundColor: group.color }]}>
              <MaterialCommunityIcons name={group.icon} size={12} color="#FFFFFF" />
            </View>
          </View>
        ) : (
          <View style={[styles.badge, { backgroundColor: group.color }]}>
            <MaterialCommunityIcons name={group.icon} size={20} color="#FFFFFF" />
          </View>
        )}
        <Text style={styles.groupTitle}>{title}</Text>
        <View style={[styles.count, complete && styles.countDone]}>
          {complete && <MaterialCommunityIcons name="check-bold" size={12} color={colors.primaryDark} />}
          <Text style={[styles.countText, complete && styles.countTextDone]}>
            {done}/{group.items.length}
          </Text>
        </View>
      </View>
      <View style={styles.groupTrack}>
        <View style={[styles.groupFill, { width: `${(done / group.items.length) * 100}%`, backgroundColor: group.color }]} />
      </View>

      {items.length === 0 ? (
        <View style={styles.groupEmpty}>
          <MaterialCommunityIcons name="check-decagram" size={18} color={colors.primary} />
          <Text style={styles.groupEmptyText}>{doneLabel}</Text>
        </View>
      ) : (
        items.map((item, index) => {
          const on = isChecked(item.id);
          const label = loc(item.label);
          return (
            <Pressable
              key={item.id}
              onPress={() => onToggle(item.id)}
              style={({ pressed }) => [styles.item, index > 0 && styles.itemDivider, pressed && styles.itemPressed]}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={label}
            >
              <View style={[styles.check, on && styles.checkOn]}>
                {on && <MaterialCommunityIcons name="check-bold" size={16} color="#FFFFFF" />}
              </View>
              <View style={styles.itemText}>
                <Text style={[styles.itemLabel, on && styles.itemLabelDone]}>{label}</Text>
                {(item.note || (item.must && !on)) && (
                  <View style={styles.itemMeta}>
                    {item.must && !on && (
                      <View style={styles.must}>
                        <Text style={styles.mustText}>{mustLabel}</Text>
                      </View>
                    )}
                    {item.note && <Text style={[styles.itemNote, on && styles.itemNoteDone]}>{loc(item.note)}</Text>}
                  </View>
                )}
              </View>
            </Pressable>
          );
        })
      )}
    </View>
  );
}

function FilterChip({
  label,
  icon,
  color,
  selected,
  onPress,
}: {
  label: string;
  icon: ChecklistGroup['icon'];
  color: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && !selected && styles.pressed]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <MaterialCommunityIcons name={icon} size={16} color={selected ? '#FFFFFF' : color} />
      <Text style={[styles.chipText, selected && styles.white]}>{label}</Text>
    </Pressable>
  );
}

const RING = 78;
const STROKE = 8;

function ProgressRing({ value }: { value: number }) {
  const r = (RING - STROKE) / 2;
  const c = 2 * Math.PI * r;
  return (
    <View style={styles.ring}>
      {/* Rotated so the arc starts at 12 o'clock */}
      <View style={styles.ringSvg}>
        <Svg width={RING} height={RING}>
          <Circle cx={RING / 2} cy={RING / 2} r={r} stroke="rgba(255,255,255,0.16)" strokeWidth={STROKE} fill="none" />
          {value > 0 && (
            <Circle
              cx={RING / 2}
              cy={RING / 2}
              r={r}
              stroke={value >= 1 ? '#F4C95D' : '#8EE0BE'}
              strokeWidth={STROKE}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${c} ${c}`}
              strokeDashoffset={c * (1 - Math.min(value, 1))}
            />
          )}
        </Svg>
      </View>
      {value >= 1 ? (
        <MaterialCommunityIcons name="check-bold" size={30} color="#F4C95D" />
      ) : (
        <Text style={styles.ringText}>{Math.round(value * 100)}%</Text>
      )}
    </View>
  );
}

/** A real photo behind each hike type: summer meadows, autumn red hills, winter snow, a tent camp. */
const PROFILE_PHOTO: Record<ChecklistProfile, string> = {
  summer: 'kok-zhailau',
  autumn: 'bogutty',
  winter: 'shymbulak',
  multiday: 'gear-rent',
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16, gap: 16, paddingBottom: 32 },
  pressed: { opacity: 0.75 },
  white: { color: '#FFFFFF' },
  whiteSoft: { color: 'rgba(255,255,255,0.75)' },

  profiles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  profile: {
    width: '48.5%',
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 2.5,
    borderColor: 'transparent',
  },
  profileSelected: { borderColor: colors.accent },
  profilePhoto: { height: 104, padding: 10, justifyContent: 'space-between' },
  profileTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  profileIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  profileCheck: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  profileLabel: { fontFamily: fonts.bold, fontSize: 16, color: '#FFFFFF' },
  profileCaption: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 14, color: 'rgba(255,255,255,0.85)' },

  hero: { backgroundColor: colors.primaryDark, borderRadius: radius.lg, padding: 16, gap: 14 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  heroText: { flex: 1, gap: 3 },
  heroTitle: { fontFamily: fonts.bold, fontSize: 18, color: '#FFFFFF' },
  heroCount: { fontFamily: fonts.medium, fontSize: 15, color: 'rgba(255,255,255,0.92)' },
  heroSub: { fontFamily: fonts.regular, fontSize: 13, color: 'rgba(255,255,255,0.7)' },
  ring: { width: RING, height: RING, alignItems: 'center', justifyContent: 'center' },
  ringSvg: { position: 'absolute', top: 0, left: 0, transform: [{ rotate: '-90deg' }] },
  ringText: { fontFamily: fonts.bold, fontSize: 19, color: '#FFFFFF' },
  tip: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.2)',
  },
  tipText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: 'rgba(255,255,255,0.85)' },

  filterScroll: { marginHorizontal: -16, flexGrow: 0 },
  filters: { paddingHorizontal: 16, gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipSelected: { backgroundColor: colors.primaryDark, borderColor: colors.primaryDark },
  chipText: { fontFamily: fonts.medium, fontSize: 13, color: colors.text },

  listHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: -4 },
  listTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  toggleLabel: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted },
  track: { width: 40, height: 24, borderRadius: 12, padding: 3, backgroundColor: '#C9D3CE' },
  trackOn: { backgroundColor: colors.primary },
  thumb: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#FFFFFF' },
  thumbOn: { alignSelf: 'flex-end' },

  group: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingTop: 14, paddingBottom: 12 },
  badge: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  badgePhotoBox: { width: 48, height: 48 },
  badgePhoto: { width: 48, height: 48, borderRadius: 14 },
  badgeMini: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupTitle: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  count: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
  },
  countDone: { backgroundColor: colors.primarySoft },
  countText: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted },
  countTextDone: { color: colors.primaryDark },
  groupTrack: { height: 3, marginHorizontal: 14, marginBottom: 4, borderRadius: 2, backgroundColor: colors.background, overflow: 'hidden' },
  groupFill: { height: 3, borderRadius: 2 },
  groupEmpty: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 14 },
  groupEmptyText: { fontFamily: fonts.medium, fontSize: 14, color: colors.primary },

  item: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, paddingHorizontal: 14, paddingVertical: 12 },
  itemDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  itemPressed: { backgroundColor: '#F6F9F7' },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: '#B7C3BD',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  checkOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  itemText: { flex: 1, gap: 2 },
  itemLabel: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 20, color: colors.text },
  itemLabelDone: { color: colors.muted, textDecorationLine: 'line-through' },
  itemMeta: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  itemNote: { flex: 1, fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 17, color: colors.muted },
  itemNoteDone: { color: '#9AA6A0' },
  must: { marginTop: 1, paddingHorizontal: 6, paddingVertical: 1, borderRadius: radius.sm, backgroundColor: '#FBE7DF' },
  mustText: { fontFamily: fonts.medium, fontSize: 10.5, lineHeight: 14, color: colors.accent },

  reset: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  resetDisabled: { opacity: 0.5 },
  resetText: { fontFamily: fonts.medium, fontSize: 14, color: colors.muted },
});
