import { Platform } from 'react-native';

let FileSystem, Crypto;
if (Platform.OS !== 'web') {
  FileSystem = require('expo-file-system');
  Crypto = require('expo-crypto');
}

const CACHE_DIR = Platform.OS !== 'web' && FileSystem ? `${FileSystem.cacheDirectory}tts/` : null;

// Web fallback: In-memory cache
const webCache = new Map();

async function ensureCacheDir() {
  if (Platform.OS === 'web' || !FileSystem || !CACHE_DIR) return;

  const info = await FileSystem.getInfoAsync(CACHE_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(CACHE_DIR, { intermediates: true });
  }
}

async function getCacheKey(text, language) {
  const input = `${text}${language}`;

  if (Platform.OS === 'web' || !Crypto) {
    // Simple hash for web
    let hash = 0;
    for (let i = 0; i < input.length; i++) {
      const char = input.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }

  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.MD5, input);
}

export async function getCachedAudioPath(text, language) {
  const key = await getCacheKey(text, language);

  if (Platform.OS === 'web') {
    return webCache.has(key) ? key : null;
  }

  if (!FileSystem || !CACHE_DIR) return null;

  await ensureCacheDir();
  const path = `${CACHE_DIR}${key}.mp3`;
  const info = await FileSystem.getInfoAsync(path);
  return info.exists ? path : null;
}

export async function cacheAudio(text, language, base64Audio) {
  const key = await getCacheKey(text, language);

  if (Platform.OS === 'web') {
    webCache.set(key, base64Audio);
    return key;
  }

  if (!FileSystem || !CACHE_DIR) return null;

  await ensureCacheDir();
  const path = `${CACHE_DIR}${key}.mp3`;
  await FileSystem.writeAsStringAsync(path, base64Audio, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return path;
}

export async function getOrFetchTTS(text, language, fetchTTS) {
  const cached = await getCachedAudioPath(text, language);
  if (cached) {
    if (Platform.OS === 'web') {
      return { data: webCache.get(cached), cached: true };
    }
    return { path: cached, cached: true };
  }

  const result = await fetchTTS(text, language);
  const audioBase64 = result.audio || result.audios?.[0];
  if (!audioBase64) {
    throw new Error('No audio in TTS response');
  }

  const path = await cacheAudio(text, language, audioBase64);

  if (Platform.OS === 'web') {
    return { data: audioBase64, cached: false, result };
  }

  return { path, cached: false, result };
}
