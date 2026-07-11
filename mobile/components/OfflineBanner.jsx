import { View, Text, StyleSheet } from 'react-native';

const LAYER_CONFIG = {
  online: { visible: false },
  sms: {
    visible: true,
    color: '#f59e0b',
    bg: '#fef3c7',
    message: 'Limited connectivity — SOS will be sent via SMS',
  },
  offline: {
    visible: true,
    color: '#dc2626',
    bg: '#fee2e2',
    message: 'No connection — SOS will be queued and sent when online',
  },
};

export default function OfflineBanner({ layer = 'online', isDegraded = false }) {
  const config = LAYER_CONFIG[layer] || LAYER_CONFIG.offline;

  if (!config.visible && !isDegraded) return null;

  const message = isDegraded && layer === 'online'
    ? 'Connection degraded — some features may be limited'
    : config.message;

  const color = isDegraded && layer === 'online' ? '#f59e0b' : config.color;
  const bg = isDegraded && layer === 'online' ? '#fef3c7' : config.bg;

  return (
    <View style={[styles.banner, { backgroundColor: bg, borderColor: color }]}>
      <Text style={[styles.text, { color }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  text: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
});
