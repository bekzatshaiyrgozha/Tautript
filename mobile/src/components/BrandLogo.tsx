import { useId } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { LOGOS } from '../data/media';
import { fonts } from '../theme';

const PALETTE = ['#1F4D40', '#2E6FA8', '#C0562B', '#6B4FA0', '#2D7D8C', '#9A6200', '#B3261E', '#3C7A6B'];

function colorFor(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

function initials(name: string) {
  const words = name.replace(/[`'’]/g, '').split(/[\s\-_.]+/).filter(Boolean);
  if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase().replace(/[^A-ZА-ЯӘҒҚҢӨҰҮҺІЁ0-9]/gi, '');
}

/**
 * Company logo: the real one from its website when we have it (assets/logos),
 * otherwise a clean monogram tile in a stable brand-like colour.
 */
export function BrandLogo({ id, name, size = 40, color }: { id: string; name: string; size?: number; color?: string }) {
  const source = LOGOS[id];
  const r = size * 0.28;
  if (source) {
    return (
      <View style={[styles.tile, { width: size, height: size, borderRadius: r }]}>
        <Image source={source} style={{ width: size - 4, height: size - 4, borderRadius: r - 2 }} resizeMode="contain" />
      </View>
    );
  }
  return <MountainBadge id={id} name={name} size={size} color={color ?? colorFor(id)} radius={r} />;
}

/** Darken a #RRGGBB colour (amount 0–1) for the badge gradient. */
function shade(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(v * (1 - amount));
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(f);
  return `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Made-up emblem for a company whose logo we couldn't find: a two-peak mountain in the brand colour
 * with the company's first letter cut into the front peak.
 */
function MountainBadge({ id, name, size, color, radius }: { id: string; name: string; size: number; color: string; radius: number }) {
  const gid = `badge-${id.replace(/[^a-zA-Z0-9_-]/g, '')}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const letter = initials(name).charAt(0) || '•';
  return (
    <View style={[styles.mono, { width: size, height: size, borderRadius: radius }]}>
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 64 64">
        <Defs>
          <LinearGradient id={gid} x1="0" y1="0" x2="0.4" y2="1">
            <Stop offset="0" stopColor={shade(color, -0.0)} />
            <Stop offset="1" stopColor={shade(color, 0.45)} />
          </LinearGradient>
        </Defs>
        <Rect width="64" height="64" fill={`url(#${gid})`} />
        <Circle cx="49" cy="15" r="4.5" fill="#FFD9A8" opacity={0.9} />
        {/* back peak */}
        <Path d="M27 54 L44 27 L62 54 Z" fill="#FFFFFF" opacity={0.3} />
        {/* front peak with a shaded right face for depth */}
        <Path d="M3 54 L24 17 L45 54 Z" fill="#FFFFFF" />
        <Path d="M24 17 L45 54 L31 54 Z" fill={color} opacity={0.18} />
        {/* snow line */}
        <Path d="M24 17 L29.5 26.6 L26.6 25.2 L24 28 L21.2 25.2 L18.6 26.6 Z" fill={color} opacity={0.22} />
        <Rect x="0" y="54" width="64" height="10" fill={shade(color, 0.55)} opacity={0.5} />
      </Svg>
      <View style={[styles.letterBox, { left: size * 0.12, width: size * 0.5, top: size * 0.5, height: size * 0.34 }]}>
        <Text style={[styles.monoText, { color: shade(color, 0.15), fontSize: size * 0.27, lineHeight: size * 0.32 }]}>{letter}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E4EAE6',
    overflow: 'hidden',
  },
  mono: { overflow: 'hidden' },
  letterBox: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  monoText: { fontFamily: fonts.bold, color: '#FFFFFF', letterSpacing: 0.5 },
});
