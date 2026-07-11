import { useState, useEffect, useCallback, useRef } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { detectConnectivityLayer } from '../services/offline';

export function useConnectivity() {
  const [layer, setLayer] = useState('online');
  const [isDegraded, setIsDegraded] = useState(false);
  const pingInterval = useRef(null);

  const refresh = useCallback(async () => {
    try {
      const detectedLayer = await detectConnectivityLayer();
      setLayer(detectedLayer);

      const netState = await NetInfo.fetch();
      if (netState.isConnected && detectedLayer !== 'online') {
        setIsDegraded(true);
      } else {
        setIsDegraded(false);
      }
    } catch (err) {
      console.error('useConnectivity refresh error:', err);
      setLayer('offline');
      setIsDegraded(true);
    }
  }, []);

  useEffect(() => {
    refresh();

    const unsubscribe = NetInfo.addEventListener(() => {
      refresh();
    });

    pingInterval.current = setInterval(refresh, 30000);

    return () => {
      unsubscribe();
      if (pingInterval.current) clearInterval(pingInterval.current);
    };
  }, [refresh]);

  return {
    layer,
    isOnline: layer === 'online',
    isDegraded,
    isSMSOnly: layer === 'sms',
    isOffline: layer === 'offline',
    refresh,
  };
}

export default useConnectivity;
