import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import NetInfo from '@react-native-community/netinfo';

const MODEL_FILENAME = 'qwen3-0.5b-q4_k_m.gguf';
const MODEL_URL =
  'https://huggingface.co/Qwen/Qwen3-0.5B-GGUF/resolve/main/qwen3-0.5b-q4_k_m.gguf';

let llamaContext = null;
let initPromise = null;
let downloadProgress = 0;

export function getModelPath() {
  if (Platform.OS === 'web') return null;
  return `${FileSystem.documentDirectory}${MODEL_FILENAME}`;
}

export function getDownloadProgress() {
  return downloadProgress;
}

export async function isModelDownloaded() {
  if (Platform.OS === 'web') return false;
  const info = await FileSystem.getInfoAsync(getModelPath());
  return info.exists;
}

export async function downloadModel(onProgress) {
  if (Platform.OS === 'web') {
    throw new Error('Model download is not available on web');
  }

  const net = await NetInfo.fetch();
  if (net.type !== 'wifi') {
    throw new Error('Model download requires WiFi connection');
  }

  const downloadResumable = FileSystem.createDownloadResumable(
    MODEL_URL,
    getModelPath(),
    {},
    (progress) => {
      downloadProgress =
        progress.totalBytesExpectedToWrite > 0
          ? progress.totalBytesWritten / progress.totalBytesExpectedToWrite
          : 0;
      onProgress?.(downloadProgress);
    }
  );

  const result = await downloadResumable.downloadAsync();
  return result?.uri;
}

export async function initLocalAI(onProgress) {
  if (Platform.OS === 'web') {
    console.warn('Local AI is not available on web');
    return null;
  }

  if (llamaContext) return llamaContext;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const downloaded = await isModelDownloaded();
    if (!downloaded) {
      await downloadModel(onProgress);
    }

    try {
      console.warn('Local AI inference is disabled in this build.');
      llamaContext = null;
      return llamaContext;
    } catch (err) {
      console.error('Local AI init error:', err);
      initPromise = null;
      throw err;
    }
  })();

  return initPromise;
}

export async function generateEvacuationNarration(turnInstruction, language = 'en') {
  if (Platform.OS === 'web') {
    return turnInstruction; // Fallback on web
  }

  try {
    const ctx = await initLocalAI();
    if (!ctx) return turnInstruction;

    const prompt = `You are an emergency evacuation guide. Rephrase this navigation instruction clearly and calmly in ${language} in one short sentence (max 20 words): "${turnInstruction}"`;

    const result = await ctx.completion({
      prompt,
      n_predict: 80,
      temperature: 0.3,
      stop: ['\n\n'],
    });

    return result.text?.trim() || turnInstruction;
  } catch (err) {
    console.error('generateEvacuationNarration error:', err);
    return turnInstruction;
  }
}

export async function releaseLocalAI() {
  if (llamaContext) {
    try {
      await llamaContext.release();
    } catch (err) {
      console.error('releaseLocalAI error:', err);
    }
    llamaContext = null;
    initPromise = null;
  }
}
