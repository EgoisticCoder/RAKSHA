import { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Pressable,
  Linking,
  Image,
  ScrollView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { getActiveSOS } from '../../services/api';

const SEVERITY_LABELS = {
  1: 'Stable',
  2: 'Minor',
  3: 'Moderate',
  4: 'Urgent',
  5: 'Critical',
};

export default function VictimScreen() {
  const router = useRouter();
  const { incident_id } = useLocalSearchParams();
  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getActiveSOS()
      .then((data) => {
        const found = data.find((item) => item.sos?.incident_id === incident_id);
        setIncident(found);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [incident_id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (!incident) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>Incident not found</Text>
      </View>
    );
  }

  const { sos, person } = incident;

  const callVictim = () => {
    if (person?.phone) {
      Linking.openURL(`tel:${person.phone}`);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.incidentId}>{sos.incident_id}</Text>
        <View style={[styles.severityBadge, { backgroundColor: sos.severity >= 4 ? '#dc2626' : '#f59e0b' }]}>
          <Text style={styles.severityText}>
            {SEVERITY_LABELS[sos.severity] || 'Unknown'} ({sos.severity}/5)
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Disaster Type</Text>
        <Text style={styles.value}>{sos.disaster_type}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Condition</Text>
        <Text style={styles.value}>{sos.condition_text || 'No description provided'}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Location</Text>
        <Text style={styles.value}>
          {sos.lat?.toFixed?.(5)}, {sos.lng?.toFixed?.(5)}
        </Text>
        <Text style={styles.meta}>Accuracy: {sos.accuracy_m?.toFixed?.(0)}m | Channel: {sos.channel}</Text>
      </View>

      {person && (
        <View style={styles.section}>
          <Text style={styles.label}>Victim</Text>
          <Text style={styles.value}>{person.name || 'Unknown'}</Text>
          {person.phone ? (
            <Pressable style={styles.callButton} onPress={callVictim}>
              <Text style={styles.callText}>Call {person.phone}</Text>
            </Pressable>
          ) : null}
        </View>
      )}

      {sos.photo_url && (
        <View style={styles.section}>
          <Text style={styles.label}>Photo Evidence</Text>
          <Image source={{ uri: sos.photo_url }} style={styles.photo} resizeMode="cover" />
        </View>
      )}

      <Pressable
        style={styles.navigateButton}
        onPress={() => {
          const destination = `https://www.google.com/maps/dir/?api=1&destination=${sos.lat},${sos.lng}&travelmode=driving`;
          Linking.openURL(destination);
        }}
      >
        <Text style={styles.navigateText}>Navigate</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  error: {
    color: '#6b7280',
    fontSize: 15,
  },
  header: {
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderColor: '#e5e7eb',
  },
  incidentId: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  severityBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 8,
  },
  severityText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  section: {
    padding: 16,
    backgroundColor: '#fff',
    marginTop: 8,
    marginHorizontal: 16,
    borderRadius: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
  },
  value: {
    fontSize: 16,
    color: '#111827',
    marginTop: 4,
  },
  meta: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 4,
  },
  callButton: {
    marginTop: 8,
    backgroundColor: '#059669',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  callText: {
    color: '#fff',
    fontWeight: '600',
  },
  photo: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginTop: 8,
  },
  navigateButton: {
    backgroundColor: '#2563eb',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  navigateText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
