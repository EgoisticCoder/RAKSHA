import * as Location from 'expo-location';

let watchSubscription = null;

export async function requestLocationPermissions() {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === 'granted';
}

export async function getCurrentPosition() {
  const granted = await requestLocationPermissions();
  if (!granted) {
    throw new Error('Location permission denied');
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.BestForNavigation,
  });

  return formatPosition(position);
}

export function formatPosition(position) {
  return {
    lat: position.coords.latitude,
    lng: position.coords.longitude,
    accuracy: position.coords.accuracy,
    timestamp: position.timestamp,
    low_accuracy: position.coords.accuracy > 25,
  };
}

export async function watchPosition(callback) {
  const granted = await requestLocationPermissions();
  if (!granted) {
    throw new Error('Location permission denied');
  }

  if (watchSubscription) {
    watchSubscription.remove();
  }

  watchSubscription = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.BestForNavigation,
      timeInterval: 5000,
      distanceInterval: 5,
    },
    (position) => {
      callback(formatPosition(position));
    }
  );

  return watchSubscription;
}

export function stopWatching() {
  if (watchSubscription) {
    watchSubscription.remove();
    watchSubscription = null;
  }
}
