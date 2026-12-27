import { useId } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { colors, fonts } from '../theme';

/**
 * TauTrip mark ("Tau-peak"): a Tian Shan peak split by a negative-space "T" — for Tau ("mountain")
 * and Trip — with an alpenglow-orange summit and a lower ridge behind it.
 * Geometry lives on a 100×100 grid; the container is an app-icon rounded square (28% radius).
 * `light` draws a white tile with green shapes, for use on top of photos.
 */
const MARK = {
  summit: 'M45 19 L58.6 44 L31.4 44 Z',
  faceLeft: 'M27.6 51 L41.5 51 L41.5 76 L14 76 Z',
  faceRight: 'M48.5 51 L62.4 51 L76 76 L48.5 76 Z',
  ridge: 'M74 50 L88 76 L75.2 76 L67.56 61.96 Z',
};

const PALETTE = {
  dark: { from: '#2B6A58', to: '#1A4337', left: '#FFFFFF', right: '#CFE3DA', ridge: '#7FAE9D' },
  light: { from: '#FFFFFF', to: '#EAF2EE', left: colors.primaryDark, right: '#4F8C7B', ridge: '#A9CCBF' },
};

export function LogoMark({ size = 40, light = false }: { size?: number; light?: boolean }) {
  // Each logo needs its own gradient id: on web all SVG ids share one page.
  const gradientId = `logo-bg-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const p = light ? PALETTE.light : PALETTE.dark;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={p.from} />
          <Stop offset="1" stopColor={p.to} />
        </LinearGradient>
      </Defs>
      <Rect width="100" height="100" rx="28" fill={`url(#${gradientId})`} />
      <Path d={MARK.ridge} fill={p.ridge} />
      <Path d={MARK.summit} fill={colors.accent} />
      <Path d={MARK.faceLeft} fill={p.left} />
      <Path d={MARK.faceRight} fill={p.right} />
    </Svg>
  );
}

/** Mark + "TauTrip" wordmark, sized so the cap height sits centred on the mark. */
export function Logo({
  size = 36,
  light = false,
  style,
}: {
  size?: number;
  light?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  // JUZ40: cap height 0.70em, ascent 1.0em, descent 0.29em — the default line box centre
  // matches the cap-height centre, so alignItems: 'center' lines the caps up with the mark.
  const fontSize = Math.round(size * 0.64);
  return (
    <View style={[styles.row, { gap: Math.round(size * 0.28) }, style]}>
      <LogoMark size={size} light={light} />
      {/* On photos the wordmark goes all-white (orange stays in the mark) so it holds up over bright skies. */}
      <Text
        style={[styles.word, light && styles.wordLight, { fontSize, letterSpacing: -fontSize * 0.02 }]}
        numberOfLines={1}
      >
        <Text style={{ color: light ? '#FFFFFF' : colors.primaryDark }}>Tau</Text>
        <Text style={{ color: light ? '#FFFFFF' : colors.accent }}>Trip</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  word: { fontFamily: fonts.bold, includeFontPadding: false },
  wordLight: {
    textShadowColor: 'rgba(8, 24, 18, 0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
});
