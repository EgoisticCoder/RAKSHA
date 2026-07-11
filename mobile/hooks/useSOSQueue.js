import { useState, useEffect, useCallback } from 'react';
import { insertSOSQueue, syncQueue, getPendingQueue, initOfflineDB } from '../services/offline';
import useConnectivity from './useConnectivity';

export function useSOSQueue() {
  const { isOnline } = useConnectivity();
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncResults, setLastSyncResults] = useState([]);

  const refreshPendingCount = useCallback(async () => {
    await initOfflineDB();
    const pending = await getPendingQueue();
    setPendingCount(pending.length);
  }, []);

  const queueSOS = useCallback(async (payload) => {
    const id = await insertSOSQueue(payload);
    await refreshPendingCount();
    return id;
  }, [refreshPendingCount]);

  const sync = useCallback(async () => {
    if (!isOnline || syncing) return [];
    setSyncing(true);
    try {
      const results = await syncQueue();
      setLastSyncResults(results);
      await refreshPendingCount();
      return results;
    } catch (err) {
      console.error('useSOSQueue sync error:', err);
      return [];
    } finally {
      setSyncing(false);
    }
  }, [isOnline, syncing, refreshPendingCount]);

  useEffect(() => {
    initOfflineDB().then(refreshPendingCount);
  }, [refreshPendingCount]);

  useEffect(() => {
    if (isOnline && pendingCount > 0) {
      sync();
    }
  }, [isOnline, pendingCount, sync]);

  return {
    pendingCount,
    syncing,
    lastSyncResults,
    queueSOS,
    sync,
    refreshPendingCount,
  };
}

export default useSOSQueue;
