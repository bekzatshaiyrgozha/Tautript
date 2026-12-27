import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { useI18n } from '../i18n';
import { colors } from '../theme';
import { WebPortal } from './WebPortal';

type Props = { visible: boolean; onClose: () => void; children: ReactNode };

/** Centered card over a dimmed screen, with a soft fade-and-zoom entrance. */
export function Dialog({ visible, onClose, children }: Props) {
  const { t } = useI18n();
  const progress = useRef(new Animated.Value(0)).current;
  // Keep it mounted while the closing animation plays.
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) setMounted(true);
    Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: visible ? 260 : 180,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
    }).start(({ finished }) => {
      if (finished && !visible) setMounted(false);
    });
  }, [visible, progress]);

  if (!mounted) return null;

  const content = (
    <View style={styles.root}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: progress }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t('common.close')} />
      </Animated.View>
      <Animated.View
        style={[
          styles.card,
          {
            opacity: progress,
            transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }],
          },
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );

  // Web preview: a fixed overlay stays inside the iPhone frame (a Modal would cover the whole page)
  if (Platform.OS === 'web') {
    return (
      <WebPortal>
        <View style={webOverlay}>{content}</View>
      </WebPortal>
    );
  }

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      {content}
    </Modal>
  );
}

const webOverlay = { position: 'fixed', top: 0, right: 0, bottom: 0, left: 0, zIndex: 1000 } as unknown as ViewStyle;

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  backdrop: { backgroundColor: 'rgba(8,22,17,0.55)' },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.card,
    borderRadius: 28,
    padding: 22,
    gap: 14,
    shadowColor: '#0F2A22',
    shadowOpacity: 0.25,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 14 },
    elevation: 16,
  },
});
