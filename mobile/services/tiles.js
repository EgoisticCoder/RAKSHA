import { Platform } from 'react-native';
import Constants from 'expo-constants';
import NetInfo from '@react-native-community/netinfo';

let FileSystem;
if (Platform.OS !== 'web') {
  FileSystem = require('expo-file-system');
}

const MAP_STYLE_URL =
  process.env.EXPO_PUBLIC_MAP_STYLE_URL ||
  Constants.expoConfig?.extra?.mapStyleUrl ||
  'https://demotiles.maplibre.org/style.json';

const REGIONS = [
  {
    name: 'assam',
    bounds: [
      [89.7, 24.0],
      [97.5, 28.0],
    ],
    minZoom: 10,
    maxZoom: 16,
  },
  {
    name: 'west_bengal',
    bounds: [
      [85.8, 21.5],
      [89.9, 27.2],
    ],
    minZoom: 10,
    maxZoom: 16,
  },
];

const DOWNLOAD_FLAG_KEY = '@raksha/tiles_downloaded';

export async function areTilesDownloaded() {
  if (Platform.OS === 'web' || !FileSystem) return false;

  try {
    const flag = await FileSystem.readAsStringAsync(
      `${FileSystem.documentDirectory}${DOWNLOAD_FLAG_KEY}`
    ).catch(() => null);
    return flag === 'true';
  } catch {
    return false;
  }
}

export async function downloadOfflineTiles(onProgress) {
  if (Platform.OS === 'web') {
    console.warn('Offline tile download not available on web');
    return { skipped: true, reason: 'web_not_supported' };
  }

  const net = await NetInfo.fetch();
  if (net.type !== 'wifi') {
    console.warn('Offline tile download skipped: WiFi required');
    return { skipped: true, reason: 'wifi_required' };
  }

  try {
    console.warn('Offline tile download is disabled in this build.');
    return { skipped: true, reason: 'dependency_removed' };
  } catch (err) {
    console.error('downloadOfflineTiles error:', err);
    return { success: false, error: err.message };
  }
}

export async function ensureOfflineTiles(onProgress) {
  const downloaded = await areTilesDownloaded();
  if (downloaded) return { alreadyDownloaded: true };
  return downloadOfflineTiles(onProgress);
}

export { MAP_STYLE_URL, REGIONS };
