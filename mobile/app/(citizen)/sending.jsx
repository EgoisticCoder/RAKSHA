import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import useRealtime from '../../hooks/useRealtime';

export default function SendingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [status, setStatus] = useState('Sending your SOS request...');

  useRealtime({
    onSOSUpdated: (data) => {
      if (data?.sos?.status === 'assigned' && data?.sos?.incident_id) {
        router.replace({
          pathname: '/(citizen)/assigned',
          params: { incident_id: data.sos.incident_id },
        });
      }
    },
  });

  useEffect(() => {
    if (params.via === 'sms') {
      setStatus('SOS sent via SMS. Waiting for confirmation...');
    } else if (params.via === 'queued') {
      setStatus('SOS saved offline. Will send when connection returns.');
    }
  }, [params.via]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#dc2626" />
      <Text style={styles.title}>Sending SOS</Text>
      <Text style={styles.status}>{status}</Text>
      <Text style={styles.hint}>Please stay calm. Help is being dispatched.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    marginTop: 20,
  },
  status: {
    fontSize: 15,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 12,
  },
  hint: {
    fontSize: 13,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 24,
  },
});
