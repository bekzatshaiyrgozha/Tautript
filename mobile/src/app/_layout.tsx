import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { MountainThumb } from '../components/MountainThumb';
import { PhoneFrame } from '../components/PhoneFrame';
import { I18nProvider, useI18n } from '../i18n';
import { AuthProvider, useAuth } from '../state/auth';
import { StoreProvider } from '../state/store';
import { colors, fonts } from '../theme';

export default function RootLayout() {
  return (
    <I18nProvider>
      <AuthProvider>
        <StoreProvider>
          <PhoneFrame>
            <RootNavigator />
          </PhoneFrame>
          <StatusBar style="dark" />
        </StoreProvider>
      </AuthProvider>
    </I18nProvider>
  );
}

const FONT_FILES = {
  [fonts.regular]: require('../../assets/fonts/Juz40-Regular.otf'),
  [fonts.medium]: require('../../assets/fonts/Juz40-Medium.otf'),
  [fonts.bold]: require('../../assets/fonts/Juz40-Bold.otf'),
};

function RootNavigator() {
  const { status } = useAuth();
  const { t } = useI18n();
  const [fontsLoaded, fontError] = useFonts(FONT_FILES);

  if (status === 'loading' || (!fontsLoaded && !fontError)) {
    return (
      <View style={styles.splash}>
        <MountainThumb size={84} />
        <Text style={styles.splashText}>TauTrip</Text>
        <ActivityIndicator color={colors.primary} style={styles.spinner} />
      </View>
    );
  }

  const signedIn = status === 'signedIn';
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text, fontFamily: fonts.bold },
        headerBackTitleStyle: { fontFamily: fonts.regular },
        headerBackTitle: t('common.back'),
        // iOS 26 draws a see-through header by default, so content slid under it. Keep it solid.
        headerTransparent: false,
        headerStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.background },
        // Slow, smooth screen transitions.
        animation: 'slide_from_right',
        animationDuration: 450,
      }}
    >
      {/* Only for logged-in users */}
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="mountain/[id]" />
        <Stack.Screen name="route/[id]" />
        <Stack.Screen name="tour/[id]" />
        <Stack.Screen name="compare" />
        <Stack.Screen name="checklist" />
        <Stack.Screen name="credits" />
      </Stack.Protected>

      {/* Only for guests: login / register */}
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: colors.background },
  splashText: { fontFamily: fonts.bold, fontSize: 28, color: colors.primaryDark, letterSpacing: -0.8 },
  spinner: { marginTop: 8 },
});
