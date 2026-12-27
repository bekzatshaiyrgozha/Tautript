import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet } from 'react-native';

import { useI18n } from '../i18n';
import { useStore } from '../state/store';
import { colors } from '../theme';

/**
 * Heart that saves a tour company to Favorites → Companies.
 * `variant`: `soft` = round grey-green button for white cards, `photo` = white bubble for photos.
 */
export function CompanyHeartButton({
  id,
  size = 18,
  variant = 'soft',
}: {
  id: string;
  size?: number;
  variant?: 'soft' | 'photo';
}) {
  const { t } = useI18n();
  const { isFavoriteCompany, toggleFavoriteCompany } = useStore();
  const active = isFavoriteCompany(id);
  const box = size + 14;
  return (
    <Pressable
      onPress={() => toggleFavoriteCompany(id)}
      hitSlop={8}
      style={({ pressed }) => [
        styles.button,
        { width: box, height: box, borderRadius: box / 2 },
        variant === 'photo' ? styles.photo : styles.soft,
        active && variant === 'soft' && styles.softActive,
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={t(active ? 'fav.companyRemove' : 'fav.companyAdd')}
    >
      <Ionicons name={active ? 'heart' : 'heart-outline'} size={size} color={active ? colors.heart : colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', justifyContent: 'center' },
  soft: { backgroundColor: colors.background },
  softActive: { backgroundColor: '#FCE8EB' },
  photo: { backgroundColor: 'rgba(255,255,255,0.94)' },
  pressed: { opacity: 0.75, transform: [{ scale: 0.94 }] },
});
