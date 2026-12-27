import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Tabs } from 'expo-router/js-tabs';
import { useMemo, useRef, useState, type ComponentRef } from 'react';
import { LayoutAnimation, PanResponder, Platform, Pressable, StyleSheet, Text, UIManager, View } from 'react-native';

// Android needs this switch for LayoutAnimation (the capsule sliding while you drag).
if (Platform.OS === 'android') UIManager.setLayoutAnimationEnabledExperimental?.(true);
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n, type StringKey } from '../../i18n';
import { colors, fonts } from '../../theme';

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

const BAR_PADDING = 10;
const ITEM_SIZE = 44;

const TABS: Record<string, { label: StringKey; active: IconName; inactive: IconName }> = {
  index: { label: 'tabs.home', active: 'home-variant', inactive: 'home-variant-outline' },
  tours: { label: 'tabs.tours', active: 'image-filter-hdr', inactive: 'image-filter-hdr-outline' },
  equipment: { label: 'tabs.equipment', active: 'bag-personal', inactive: 'bag-personal-outline' },
  favorites: { label: 'tabs.favorites', active: 'heart', inactive: 'heart-outline' },
  profile: { label: 'tabs.profile', active: 'account-circle', inactive: 'account-circle-outline' },
};

type BarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigateToTab: (routeKey: string) => void;
};

/**
 * Floating pill tab bar: the active tab gets a green capsule with its label.
 * It is inset from the screen edges, so nothing hides under the rounded phone corners.
 * Like Instagram, you can also press the bar and slide sideways: the capsule follows the finger,
 * and the tab under it opens when you let go.
 */
function TabBar({ state, navigateToTab }: BarProps) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const [hover, setHover] = useState<number | null>(null);

  // Latest values for the gesture handlers, which are created once.
  const live = useRef({ state, navigateToTab });
  live.current = { state, navigateToTab };
  const hoverRef = useRef<number | null>(null);
  const barRef = useRef<ComponentRef<typeof View>>(null);
  const bar = useRef({ left: 0, width: 0 });

  const pan = useMemo(() => {
    const setHovered = (index: number | null) => {
      if (hoverRef.current === index) return;
      hoverRef.current = index;
      LayoutAnimation.configureNext(LayoutAnimation.create(180, 'easeInEaseOut', 'opacity'));
      setHover(index);
    };
    // While dragging every tab is a 44px circle spread evenly across the bar, so the tab under the finger
    // is the nearest of those evenly spaced centres.
    const slotAt = (pageX: number) => {
      const count = live.current.state.routes.length;
      const { left, width } = bar.current;
      if (!width || count < 2) return null;
      const step = (width - 2 * BAR_PADDING - ITEM_SIZE) / (count - 1);
      const index = Math.round((pageX - left - BAR_PADDING - ITEM_SIZE / 2) / step);
      return Math.max(0, Math.min(count - 1, index));
    };
    const sideways = (dx: number, dy: number) => Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy);
    const finish = (open: boolean) => {
      const index = hoverRef.current;
      const { state: s, navigateToTab: go } = live.current;
      setHovered(null);
      const route = index !== null ? s.routes[index] : undefined;
      if (open && route && index !== s.index) go(route.key);
    };
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => sideways(g.dx, g.dy),
      onMoveShouldSetPanResponderCapture: (_, g) => sideways(g.dx, g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        const pageX = e.nativeEvent.pageX;
        barRef.current?.measureInWindow((left: number, _top: number, width: number) => {
          bar.current = { left, width };
          setHovered(slotAt(pageX));
        });
      },
      onPanResponderMove: (e) => setHovered(slotAt(e.nativeEvent.pageX)),
      onPanResponderRelease: () => finish(true),
      onPanResponderTerminate: () => finish(false),
    });
  }, []);

  const shown = hover ?? state.index;
  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]} pointerEvents="box-none">
      <View ref={barRef} style={styles.bar} {...pan.panHandlers}>
        {state.routes.map((route, index) => {
          const tab = TABS[route.name];
          if (!tab) return null;
          const focused = state.index === index;
          const lit = shown === index;
          const showLabel = lit && hover === null;
          const onPress = () => {
            if (!focused) navigateToTab(route.key);
          };
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              style={[styles.item, lit && (showLabel ? styles.itemActive : styles.itemDragging)]}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={t(tab.label)}
            >
              <MaterialCommunityIcons name={lit ? tab.active : tab.inactive} size={lit ? 22 : 24} color={lit ? '#FFFFFF' : colors.muted} />
              {showLabel && (
                <Text style={styles.label} numberOfLines={1}>
                  {t(tab.label)}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...(props as unknown as BarProps)} />}
      screenOptions={{ headerShown: false, animation: 'shift', sceneStyle: { backgroundColor: colors.background } }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="tours" />
      <Tabs.Screen name="equipment" />
      <Tabs.Screen name="favorites" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 14 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 64,
    paddingHorizontal: BAR_PADDING,
    borderRadius: 32,
    backgroundColor: colors.card,
    shadowColor: '#0F2A22',
    shadowOpacity: 0.16,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  item: {
    height: ITEM_SIZE,
    minWidth: ITEM_SIZE,
    borderRadius: ITEM_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
  },
  // Shrinks (label ellipsis) rather than pushing Profile past the bar's edge if a label is ever too long
  itemActive: { backgroundColor: colors.primaryDark, paddingHorizontal: 12, flexShrink: 1 },
  itemDragging: { backgroundColor: colors.primaryDark, transform: [{ scale: 1.12 }] },
  label: { fontFamily: fonts.bold, fontSize: 12, color: '#FFFFFF', flexShrink: 1 },
});
