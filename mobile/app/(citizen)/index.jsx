import { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import SOSButton from '../../components/SOSButton';
import LanguagePicker from '../../components/LanguagePicker';
import VoiceRecorder from '../../components/VoiceRecorder';
import PhotoPicker from '../../components/ImagePicker';
import OfflineBanner from '../../components/OfflineBanner';
import useConnectivity from '../../hooks/useConnectivity';
import useSOSQueue from '../../hooks/useSOSQueue';
import { getCurrentPosition } from '../../services/location';
import { detectConnectivityLayer } from '../../services/offline';
import { createSOS } from '../../services/api';
import { sendSMS } from '../../services/sms';

export default function CitizenStandby() {
  const router = useRouter();
  const { layer, isDegraded } = useConnectivity();
  const { queueSOS } = useSOSQueue();
  const [language, setLanguage] = useState('hi');
  const [conditionText, setConditionText] = useState('');
  const [photoUri, setPhotoUri] = useState(null);
  const [gps, setGps] = useState(null);
  const [sending, setSending] = useState(false);

  const refreshGPS = useCallback(async () => {
    try {
      const position = await getCurrentPosition();
      setGps(position);
    } catch (err) {
      Alert.alert('GPS Error', 'Unable to get location. Please enable GPS.');
    }
  }, []);

  useEffect(() => {
    refreshGPS();
  }, [refreshGPS]);

  const handleSOS = async () => {
    if (sending) return;
    setSending(true);

    try {
      let position = gps;
      if (!position) {
        position = await getCurrentPosition();
        setGps(position);
      }

      const connectivity = await detectConnectivityLayer();
      const payload = {
        name: 'Citizen',
        age: 0,
        language,
        phone: '',
        lat: position.lat,
        lng: position.lng,
        accuracy_m: position.accuracy,
        condition_text: conditionText,
        channel: connectivity === 'online' ? 'app' : connectivity,
      };

      router.push({
        pathname: '/(citizen)/sending',
        params: { connectivity },
      });

      if (connectivity === 'online') {
        const result = await createSOS(payload, photoUri);
        router.replace({
          pathname: '/(citizen)/assigned',
          params: { incident_id: result.incident_id },
        });
      } else if (connectivity === 'sms') {
        await sendSMS({
          lat: position.lat,
          lng: position.lng,
          severity: 3,
          condition: conditionText,
        });
        router.replace({
          pathname: '/(citizen)/sending',
          params: { via: 'sms' },
        });
      } else {
        await queueSOS(payload);
        router.replace({
          pathname: '/(citizen)/sending',
          params: { via: 'queued' },
        });
      }
    } catch (err) {
      console.error('SOS trigger error:', err);
      Alert.alert('Error', 'Failed to send SOS. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.container}>
      <OfflineBanner layer={layer} isDegraded={isDegraded} />

      <View style={styles.content}>
        <Text style={styles.heading}>Emergency SOS</Text>
        <Text style={styles.subheading}>
          Hold the button for 2 seconds to send help request
        </Text>

        <LanguagePicker onChange={setLanguage} />

        <View style={styles.gpsBox}>
          <Text style={styles.gpsLabel}>GPS Status</Text>
          {gps ? (
            <>
              <Text style={styles.gpsText}>
                {gps.lat.toFixed(5)}, {gps.lng.toFixed(5)}
              </Text>
              <Text style={[styles.gpsAccuracy, gps.low_accuracy && styles.gpsLow]}>
                Accuracy: {gps.accuracy?.toFixed(0)}m
                {gps.low_accuracy ? ' (Low)' : ' (Good)'}
              </Text>
            </>
          ) : (
            <Text style={styles.gpsText}>Acquiring location...</Text>
          )}
        </View>

        <VoiceRecorder
          language={language}
          onTranscript={setConditionText}
        />

        <PhotoPicker onPhotoSelected={setPhotoUri} />

        <View style={styles.sosContainer}>
          <SOSButton onTrigger={handleSOS} disabled={sending} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  content: {
    flex: 1,
    padding: 20,
    alignItems: 'center',
  },
  heading: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
    marginTop: 8,
  },
  subheading: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 8,
  },
  gpsBox: {
    width: '100%',
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    marginVertical: 8,
  },
  gpsLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },
  gpsText: {
    fontSize: 14,
    color: '#111827',
    marginTop: 4,
  },
  gpsAccuracy: {
    fontSize: 12,
    color: '#059669',
    marginTop: 2,
  },
  gpsLow: {
    color: '#dc2626',
  },
  sosContainer: {
    flex: 1,
    justifyContent: 'center',
    marginTop: 20,
  },
});
