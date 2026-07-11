import { StyleSheet, View, Text, Platform } from 'react-native';

export default function RakshaMapView({
  selfLocation = null,
  victimLocation = null,
  routeCoordinates = [],
  style,
  zoomLevel = 14,
}) {
  return (
    <View style={[styles.container, styles.fallback, style]}>
      <Text style={styles.webText}>🧭 Navigation</Text>
      <Text style={styles.webSubtext}>
        Map rendering is disabled in this build. The app will hand off navigation to Google Maps.
      </Text>
      {selfLocation && (
        <Text style={styles.coordText}>
          Your location: {selfLocation.lat.toFixed(4)}, {selfLocation.lng.toFixed(4)}
        </Text>
      )}
      {victimLocation && (
        <Text style={styles.coordText}>
          Victim location: {victimLocation.lat.toFixed(4)}, {victimLocation.lng.toFixed(4)}
        </Text>
      )}
      {routeCoordinates.length > 0 && (
        <Text style={styles.coordText}>
          Route points: {routeCoordinates.length}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: 12,
  },
  map: {
    flex: 1,
  },
  fallback: {
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  webText: {
    fontSize: 24,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  webSubtext: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
  coordText: {
    fontSize: 12,
    color: '#4b5563',
    marginTop: 12,
  },
});
