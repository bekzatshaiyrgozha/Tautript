import type { ReactNode } from 'react';
import { useId } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { PHOTOS } from '../data/media';
import { LandscapeArt, type Art } from './LandscapeArt';

/** Screen photos that can borrow a place photo until their own file exists. */
const FALLBACK: Record<string, string> = {
  hero: 'kok-zhailau',
  'onboarding-1': 'kolsai',
  'onboarding-2': 'altyn-emel',
  'gear-rent': 'kolsai',
  'gear-checklist': 'kok-zhailau',
};

/**
 * A real photo of a place (assets/photos/<id>.jpg); falls back to the illustrated scene
 * when there is no photo yet. Children are drawn on top (badges, text).
 */
export function PlacePhoto({
  id,
  art = 'peak',
  style,
  children,
  shade,
}: {
  id: string;
  art?: Art;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  /** Dark gradient from the middle to the bottom, for white text on top */
  shade?: 'bottom' | 'full';
}) {
  const source = PHOTOS[id] ?? (FALLBACK[id] ? PHOTOS[FALLBACK[id]] : undefined);
  return (
    <View style={[styles.box, style]}>
      {/* Its own full-size layer with no padding, so '100%' always means the whole card */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {source ? (
          <Image source={source} style={styles.fill} resizeMode="cover" />
        ) : (
          <LandscapeArt art={art} style={StyleSheet.absoluteFill} />
        )}
        {shade && <Shade full={shade === 'full'} />}
      </View>
      {children}
    </View>
  );
}

/** Photo darkening gradient. */
export function Shade({ full = false, opacity = 0.82 }: { full?: boolean; opacity?: number }) {
  const id = `shade-${useId().replace(/:/g, '')}`;
  return (
    // Wrapped in a padding-free full-size layer: inside a padded box the svg's '100%' left a strip on iOS.
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset={full ? '0' : '0.35'} stopColor="#07150F" stopOpacity={full ? 0.25 : 0} />
            <Stop offset="1" stopColor="#07150F" stopOpacity={opacity} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', backgroundColor: '#1F4D40' },
  // An explicit size is required: without it a bundled image takes the file's own pixel size
  // (zoomed in on iOS, cropped on web). The parent layer has no padding, so 100% is the whole card.
  fill: { width: '100%', height: '100%' },
});
