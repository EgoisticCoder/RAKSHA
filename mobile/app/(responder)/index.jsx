import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { getActiveSOS } from '../../services/api';
import useRealtime from '../../hooks/useRealtime';

const SEVERITY_COLORS = {
  1: '#059669',
  2: '#84cc16',
  3: '#f59e0b',
  4: '#f97316',
  5: '#dc2626',
};

function SOSCard({ item, onPress }) {
  const sos = item.sos;
  const person = item.person;
  const color = SEVERITY_COLORS[sos.severity] || '#6b7280';

  return (
    <Pressable style={styles.card} onPress={() => onPress(item)}>
      <View style={styles.cardHeader}>
        <Text style={styles.incidentId}>{sos.incident_id}</Text>
        <View style={[styles.severityBadge, { backgroundColor: color }]}>
          <Text style={styles.severityText}>S{sos.severity}</Text>
        </View>
      </View>
      <Text style={styles.disasterType}>{sos.disaster_type}</Text>
      <Text style={styles.location}>
        {sos.lat?.toFixed?.(4)}, {sos.lng?.toFixed?.(4)}
      </Text>
      <Text style={styles.status}>Status: {sos.status}</Text>
      {person?.phone ? (
        <Text style={styles.phone}>{person.phone}</Text>
      ) : null}
    </Pressable>
  );
}

export default function DispatchList() {
  const router = useRouter();
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await getActiveSOS();
      setIncidents(data);
    } catch (err) {
      console.error('load incidents error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useRealtime({
    onNewSOS: () => load(),
    onSOSUpdated: () => load(),
    onEscalation: () => load(),
  });

  const handlePress = (item) => {
    router.push({
      pathname: '/(responder)/victim',
      params: { incident_id: item.sos.incident_id },
    });
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={incidents}
        keyExtractor={(item) => item.sos.incident_id}
        renderItem={({ item }) => <SOSCard item={item} onPress={handlePress} />}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />
        }
        ListEmptyComponent={
          <Text style={styles.empty}>No active SOS incidents</Text>
        }
        contentContainerStyle={incidents.length === 0 && styles.emptyContainer}
      />
    </View>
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  empty: {
    textAlign: 'center',
    color: '#9ca3af',
    fontSize: 15,
  },
  card: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginVertical: 6,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  incidentId: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  severityText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  disasterType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginTop: 8,
    textTransform: 'capitalize',
  },
  location: {
    fontSize: 13,
    color: '#6b7280',
    marginTop: 4,
  },
  status: {
    fontSize: 12,
    color: '#2563eb',
    marginTop: 4,
    textTransform: 'capitalize',
  },
  phone: {
    fontSize: 12,
    color: '#059669',
    marginTop: 4,
  },
});
