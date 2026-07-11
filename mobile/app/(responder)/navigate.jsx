import { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator, Linking } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import RakshaMapView from '../../components/MapView';
import { getActiveSOS, updateTeamLocation, resolveSOS } from '../../services/api';
import { watchPosition, stopWatching } from '../../services/location';

const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving';

async function fetchRoute(from, to) {
  const url = `${OSRM_BASE}/${from.lng},${from.lat};${to.lng},${to.lat}?steps=true&geometries=geojson`;
  const response = await fetch(url);
  const data = await response.json();
  if (data.code !== 'Ok' || !data.routes?.[0]) return null;

  const route = data.routes[0];
  const steps = route.legs?.[0]?.steps || [];
  const coordinates = route.geometry?.coordinates || [];

  return {
    coordinates,
    steps: steps.map((s) => ({
      instruction: s.maneuver?.instruction || s.name || 'Continue',
      distance: s.distance,
      duration: s.duration,
    })),
  };
}

export default function NavigateScreen() {
  const { incident_id, team_id = 'TEAM-001' } = useLocalSearchParams();
  const [incident, setIncident] = useState(null);
  const [selfLocation, setSelfLocation] = useState(null);
  const [routeCoords, setRouteCoords] = useState([]);
  const [currentStep, setCurrentStep] = useState(null);
  const [loading, setLoading] = useState(true);
  const locationInterval = useRef(null);

  useEffect(() => {
    getActiveSOS().then((data) => {
      const found = data.find((item) => item.sos?.incident_id === incident_id);
      setIncident(found);
      setLoading(false);
    });
  }, [incident_id]);

  const selfLocationRef = useRef(null);

  useEffect(() => {
    selfLocationRef.current = selfLocation;
  }, [selfLocation]);

  useEffect(() => {
    watchPosition((pos) => {
      setSelfLocation(pos);
    }).catch(console.error);

    locationInterval.current = setInterval(() => {
      const loc = selfLocationRef.current;
      if (loc) {
        updateTeamLocation(team_id, loc.lat, loc.lng).catch(console.error);
      }
    }, 15000);

    return () => {
      stopWatching();
      if (locationInterval.current) clearInterval(locationInterval.current);
    };
  }, [team_id]);

  useEffect(() => {
    if (!selfLocation || !incident?.sos) return;

    const victim = { lat: incident.sos.lat, lng: incident.sos.lng };
    fetchRoute(selfLocation, victim).then((route) => {
      if (!route) return;
      setRouteCoords(route.coordinates);
      if (route.steps.length > 0) {
        setCurrentStep(route.steps[0]);
      }
    });
  }, [selfLocation, incident]);

  const victim = incident?.sos
    ? { lat: incident.sos.lat, lng: incident.sos.lng }
    : null;

  const handleOpenMaps = () => {
    if (!victim) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${victim.lat},${victim.lng}&travelmode=driving`;
    Linking.openURL(url);
  };

  const handleResolve = async () => {
    await resolveSOS(incident_id);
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
      <View style={styles.mapWrap}>
        <RakshaMapView
          selfLocation={selfLocation}
          victimLocation={victim}
          routeCoordinates={routeCoords}
          style={styles.map}
        />
      </View>

      {currentStep && (
        <View style={styles.instructionBox}>
          <Text style={styles.instructionLabel}>Next Turn</Text>
          <Text style={styles.instruction}>{currentStep.instruction}</Text>
          <Text style={styles.distance}>
            {(currentStep.distance / 1000).toFixed(1)} km
          </Text>
        </View>
      )}

      <Pressable style={styles.navigateButton} onPress={handleOpenMaps}>
        <Text style={styles.navigateText}>Navigate with Google Maps</Text>
      </Pressable>

      <Pressable style={styles.resolveButton} onPress={handleResolve}>
        <Text style={styles.resolveText}>Mark Resolved</Text>
      </Pressable>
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
  mapWrap: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  instructionBox: {
    backgroundColor: '#fff',
    padding: 16,
    borderTopWidth: 1,
    borderColor: '#e5e7eb',
  },
  instructionLabel: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '600',
  },
  instruction: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginTop: 4,
  },
  distance: {
    fontSize: 13,
    color: '#2563eb',
    marginTop: 4,
  },
  navigateButton: {
    backgroundColor: '#2563eb',
    marginHorizontal: 16,
    marginTop: 12,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  navigateText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  resolveButton: {
    backgroundColor: '#059669',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  resolveText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});
