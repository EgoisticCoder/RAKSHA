import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function RolePicker() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>RAKSHA</Text>
        <Text style={styles.subtitle}>Disaster Response Platform</Text>

        <Pressable
          style={styles.button}
          onPress={() => router.push('/(citizen)')}
        >
          <Text style={styles.buttonText}>Citizen — Send SOS</Text>
          <Text style={styles.buttonSub}>Emergency help request</Text>
        </Pressable>

        <Pressable
          style={[styles.button, styles.buttonSecondary]}
          onPress={() => router.push('/(responder)')}
        >
          <Text style={styles.buttonText}>Responder — Dispatch</Text>
          <Text style={styles.buttonSub}>Rescue team dashboard</Text>
        </Pressable>

        <Pressable
          style={[styles.button, styles.buttonAdmin]}
          onPress={() => router.push('/(admin)')}
        >
          <Text style={styles.buttonText}>System Admin — Dashboard</Text>
          <Text style={[styles.buttonSub, styles.buttonSubAdmin]}>Metrics, crons & fallback logs</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  title: {
    fontSize: 42,
    fontWeight: '900',
    color: '#fff',
    textAlign: 'center',
    letterSpacing: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#94a3b8',
    textAlign: 'center',
    marginBottom: 32,
  },
  button: {
    backgroundColor: '#dc2626',
    padding: 20,
    borderRadius: 16,
  },
  buttonSecondary: {
    backgroundColor: '#2563eb',
  },
  buttonAdmin: {
    backgroundColor: '#4f46e5',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  buttonSub: {
    color: '#fecaca',
    fontSize: 13,
    marginTop: 4,
  },
  buttonSubAdmin: {
    color: '#e0e7ff',
  },
});
