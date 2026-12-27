import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Image, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';

import { PHOTOS } from '../data/media';
import { colors, fonts } from '../theme';

/** A hiker on a mountain ridge: shown until the user picks their own photo. */
const DEFAULT_PHOTO: ImageSourcePropType | undefined = PHOTOS['avatar-default'];

/** Round profile photo. Without an own photo (or if it fails to load) it shows the default mountain photo. */
export function Avatar({ uri, name, size = 44 }: { uri: string | null; name: string; size?: number }) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const box = { width: size, height: size, borderRadius: size / 2 };
  const own = uri && uri !== failedUri ? uri : null;
  const source: ImageSourcePropType | undefined = own ? { uri: own } : DEFAULT_PHOTO;

  if (source) {
    return (
      <Image
        source={source}
        style={[styles.base, box]}
        resizeMode="cover"
        onError={() => own && setFailedUri(own)}
        accessibilityLabel={name}
      />
    );
  }

  const initial = name.trim().charAt(0).toUpperCase();
  return (
    <View style={[styles.base, styles.placeholder, box]} accessibilityLabel={name}>
      {initial ? (
        <Text style={[styles.initial, { fontSize: size * 0.42 }]}>{initial}</Text>
      ) : (
        <Ionicons name="person" size={size * 0.5} color={colors.primary} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: { backgroundColor: colors.primarySoft },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: fonts.bold, color: colors.primary },
});
