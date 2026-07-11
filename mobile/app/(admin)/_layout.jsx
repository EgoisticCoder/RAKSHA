import { Stack } from 'expo-router';

export default function AdminLayout() {
  return (
    <Stack screenOptions={{ headerShown: true, headerStyle: { backgroundColor: '#4f46e5' }, headerTintColor: '#fff' }}>
      <Stack.Screen name="index" options={{ title: 'RAKSHA — Admin Panel' }} />
    </Stack>
  );
}
