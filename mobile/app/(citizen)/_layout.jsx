import { Stack } from 'expo-router';

export default function CitizenLayout() {
  return (
    <Stack screenOptions={{ headerShown: true, headerStyle: { backgroundColor: '#dc2626' }, headerTintColor: '#fff' }}>
      <Stack.Screen name="index" options={{ title: 'RAKSHA — SOS' }} />
      <Stack.Screen name="sending" options={{ title: 'Sending SOS...' }} />
      <Stack.Screen name="assigned" options={{ title: 'Help Assigned' }} />
    </Stack>
  );
}
