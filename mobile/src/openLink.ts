import * as WebBrowser from 'expo-web-browser';
import { Linking, Platform } from 'react-native';

/**
 * Opens an outside link (company site, Instagram, 2GIS, photo source).
 * On the phone it opens an in-app Safari / Chrome sheet, which also works inside Expo Go;
 * on the web it opens a new tab.
 */
export async function openLink(url: string): Promise<void> {
  if (Platform.OS === 'web') {
    await Linking.openURL(url);
    return;
  }
  try {
    await WebBrowser.openBrowserAsync(url);
  } catch {
    await Linking.openURL(url).catch(() => undefined);
  }
}
