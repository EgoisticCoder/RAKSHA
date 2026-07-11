import { useState, useRef } from 'react';
import { View, Text, Pressable, TextInput, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { proxySTT } from '../services/api';
import { getSarvamCode } from '../constants/languages';

export default function VoiceRecorder({ language = 'hi', onTranscript }) {
  const [recording, setRecording] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [manualText, setManualText] = useState('');

  const startRecording = async () => {
    if (Platform.OS === 'web') {
      alert('Voice recording is only available on mobile devices');
      return;
    }

    try {
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) return;

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording: rec } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(rec);
    } catch (err) {
      console.error('startRecording error:', err);
    }
  };

  const stopRecording = async () => {
    if (!recording || Platform.OS === 'web') return;

    try {
      setProcessing(true);
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);

      if (!uri) return;

      const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const result = await proxySTT(base64, getSarvamCode(language));
      const text = result.transcript || '';
      setTranscript(text);
      setManualText(text);
      onTranscript?.(text);
    } catch (err) {
      console.error('stopRecording error:', err);
    } finally {
      setProcessing(false);
    }
  };

  const handleTextChange = (text) => {
    setManualText(text);
    setTranscript(text);
    onTranscript?.(text);
  };

  return (
    <View style={styles.container}>
      {Platform.OS !== 'web' && (
        <Pressable
          style={[styles.button, recording && styles.buttonActive]}
          onPressIn={startRecording}
          onPressOut={stopRecording}
          disabled={processing}
        >
          {processing ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>
              {recording ? 'Recording...' : 'Hold to describe emergency'}
            </Text>
          )}
        </Pressable>
      )}

      <View style={styles.textInputContainer}>
        <Text style={styles.orText}>
          {Platform.OS !== 'web' ? 'or type your emergency details' : 'Describe your emergency'}
        </Text>
        <TextInput
          style={styles.textInput}
          placeholder="E.g., Road accident, Medical emergency, Fire..."
          placeholderTextColor="#9ca3af"
          value={manualText}
          onChangeText={handleTextChange}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
        />
      </View>

      {transcript && Platform.OS !== 'web' ? (
        <Text style={styles.transcript} numberOfLines={2}>
          Voice: {transcript}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 12,
    width: '100%',
  },
  button: {
    backgroundColor: '#2563eb',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  buttonActive: {
    backgroundColor: '#dc2626',
  },
  buttonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  textInputContainer: {
    width: '100%',
  },
  orText: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  textInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: '#111827',
    minHeight: 80,
  },
  transcript: {
    marginTop: 8,
    fontSize: 12,
    color: '#6b7280',
    fontStyle: 'italic',
  },
});
