import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState, type ComponentRef } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PhotoBackdrop, textShadow, type EntryPhoto } from '../../components/AuthScreen';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { Logo } from '../../components/Logo';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useI18n, type StringKey } from '../../i18n';
import { markOnboarded } from '../../state/onboarding';
import { colors, radius, fonts } from '../../theme';

type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

const SLIDES: { photo: EntryPhoto; title: StringKey; text: StringKey; features: [IconName, StringKey][] }[] = [
  {
    photo: 'onb1',
    title: 'onb.title1',
    text: 'onb.text1',
    features: [
      ['tag-outline', 'onb.f1a'],
      ['clock-outline', 'onb.f1b'],
      ['chart-line-variant', 'onb.f1c'],
    ],
  },
  {
    photo: 'onb2',
    title: 'onb.title2',
    text: 'onb.text2',
    features: [
      ['compare-horizontal', 'onb.f2a'],
      ['bag-personal-outline', 'onb.f2b'],
      ['open-in-new', 'onb.f2c'],
    ],
  },
  {
    photo: 'onb3',
    title: 'onb.title3',
    text: 'onb.text3',
    features: [
      ['tent', 'onb.f3a'],
      ['sleep', 'onb.f3b'],
      ['rug', 'onb.f3c'],
    ],
  },
];

/** Room for the dots + buttons pinned to the bottom, so slide texts end above them. */
const CONTROLS_HEIGHT = 150;

/** First launch: full-screen landscape slides (swipe or "Next"), then the sign-in screen. */
export default function OnboardingScreen() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const [index, setIndex] = useState(0);
  // While "Next" scrolls programmatically, ignore the in-between positions (the label would flicker)
  const target = useRef<number | null>(null);
  const last = index === SLIDES.length - 1;

  const finish = async () => {
    await markOnboarded();
    router.replace('/login');
  };

  const goTo = (i: number) => {
    if (i === index) return;
    target.current = i;
    setIndex(i);
    scrollRef.current?.scrollTo({ x: i * width, animated: true });
    setTimeout(() => {
      if (target.current === i) target.current = null; // in case the last scroll event never comes
    }, 900);
  };

  const onLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    setSize({ width: w, height: h });
  };

  return (
    <View style={styles.screen} onLayout={onLayout}>
      <StatusBar style="light" />

      {width > 0 && (
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={(e) => {
            const x = e.nativeEvent.contentOffset.x;
            scrollX.setValue(x);
            const i = Math.round(x / width);
            if (target.current !== null) {
              if (Math.abs(x - target.current * width) < 2) target.current = null;
              return;
            }
            if (i !== index && i >= 0 && i < SLIDES.length) setIndex(i);
          }}
          style={StyleSheet.absoluteFill}
        >
          {SLIDES.map((slide, i) => (
            <View key={slide.photo} style={[styles.slide, { width, height }]}>
              <PhotoBackdrop photo={slide.photo} bottom={0.94} />
              <View style={[styles.slideText, { paddingBottom: CONTROLS_HEIGHT + insets.bottom + 8 }]}>
                <View style={styles.features}>
                  {slide.features.map(([icon, label]) => (
                    <View key={label} style={styles.feature}>
                      <MaterialCommunityIcons name={icon} size={14} color="#FFFFFF" />
                      <Text style={styles.featureText}>{t(label)}</Text>
                    </View>
                  ))}
                </View>
                <Text style={styles.counter}>
                  {String(i + 1).padStart(2, '0')} / {String(SLIDES.length).padStart(2, '0')}
                </Text>
                <Text style={styles.title}>{t(slide.title)}</Text>
                <Text style={styles.text}>{t(slide.text)}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      <View style={[styles.top, { paddingTop: insets.top + 12 }]} pointerEvents="box-none">
        <Logo size={34} light />
        <LanguageSwitcher compact light />
      </View>

      <View style={[styles.controls, { paddingBottom: insets.bottom + 20 }]} pointerEvents="box-none">
        <View style={styles.dots}>
          {SLIDES.map((slide, i) => {
            const range = [(i - 1) * width, i * width, (i + 1) * width];
            const dotWidth = width
              ? scrollX.interpolate({ inputRange: range, outputRange: [8, 26, 8], extrapolate: 'clamp' })
              : i === index
                ? 26
                : 8;
            const opacity = width
              ? scrollX.interpolate({ inputRange: range, outputRange: [0.45, 1, 0.45], extrapolate: 'clamp' })
              : 1;
            return (
              <Pressable key={slide.photo} onPress={() => goTo(i)} hitSlop={6} accessibilityRole="button" accessibilityLabel={`${i + 1}`}>
                <Animated.View style={[styles.dot, { width: dotWidth, opacity }]} />
              </Pressable>
            );
          })}
        </View>

        <PrimaryButton
          label={t(last ? 'onb.start' : 'onb.next')}
          variant={last ? 'accent' : 'light'}
          icon="arrow-forward"
          style={styles.button}
          onPress={last ? finish : () => goTo(index + 1)}
        />

        <Pressable
          onPress={finish}
          hitSlop={10}
          disabled={last}
          style={[styles.skip, last && styles.hidden]}
          accessibilityRole="button"
          accessibilityElementsHidden={last}
        >
          <Text style={styles.skipText}>{t('onb.skip')}</Text>
          <Ionicons name="chevron-forward" size={14} color="rgba(255,255,255,0.8)" />
        </Pressable>
      </View>
    </View>
  );
}


const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.primaryDark, overflow: 'hidden' },
  slide: { justifyContent: 'flex-end', overflow: 'hidden' },
  slideText: { paddingHorizontal: 24, gap: 12 },
  features: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 4 },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(10,26,20,0.42)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  featureText: { fontFamily: fonts.medium, fontSize: 12.5, color: '#FFFFFF' },
  counter: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1.5, color: '#FFB894', ...textShadow },
  title: { fontFamily: fonts.bold, fontSize: 31, lineHeight: 37, letterSpacing: -0.5, color: '#FFFFFF', ...textShadow },
  text: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23, color: 'rgba(255,255,255,0.86)', ...textShadow },

  top: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  controls: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 24, gap: 16 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  dot: { height: 8, borderRadius: 4, backgroundColor: '#FFFFFF' },
  button: { height: 54 },
  skip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2, alignSelf: 'center', minHeight: 22 },
  hidden: { opacity: 0 },
  skipText: { fontFamily: fonts.medium, fontSize: 15, color: 'rgba(255,255,255,0.8)' },
});
