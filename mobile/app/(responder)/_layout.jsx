import { Stack } from 'expo-router';

export default function ResponderLayout() {
  return (
    <Stack screenOptions={{ headerShown: true, headerStyle: { backgroundColor: '#2563eb' }, headerTintColor: '#fff' }}>
      <Stack.Screen name="index" options={{ title: 'Dispatch List' }} />
      <Stack.Screen name="navigate" options={{ title: 'Navigate to Victim' }} />
      <Stack.Screen name="victim" options={{ title: 'Victim Details' }} />
    </Stack>
  );
}
