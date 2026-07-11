import { Platform } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { healthCheck, createSOS } from './api';

// Conditionally import SQLite only for local offline queue storage.
let SQLite;
if (Platform.OS !== 'web') {
  SQLite = require('expo-sqlite');
}

let db = null;

// Web fallback: In-memory queue
let webQueue = [];

export async function initOfflineDB() {
  if (Platform.OS === 'web') {
    // Web uses in-memory queue
    return { web: true };
  }

  if (db) return db;
  if (!SQLite) return null;

  db = await SQLite.openDatabaseAsync('raksha.db');
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS sos_queue (
      id TEXT PRIMARY KEY NOT NULL,
      payload TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      synced INTEGER DEFAULT 0
    );
  `);
  return db;
}

export async function insertSOSQueue(payload) {
  const id = `Q-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

  if (Platform.OS === 'web') {
    webQueue.push({
      id,
      payload: JSON.stringify(payload),
      created_at: Date.now(),
      synced: 0,
    });
    return id;
  }

  const database = await initOfflineDB();
  if (!database) return id;

  await database.runAsync(
    'INSERT INTO sos_queue (id, payload, created_at, synced) VALUES (?, ?, ?, 0)',
    [id, JSON.stringify(payload), Date.now()]
  );
  return id;
}

export async function getPendingQueue() {
  if (Platform.OS === 'web') {
    return webQueue.filter((item) => item.synced === 0);
  }

  const database = await initOfflineDB();
  if (!database || database.web) return [];

  return database.getAllAsync(
    'SELECT * FROM sos_queue WHERE synced = 0 ORDER BY created_at ASC'
  );
}

export async function markQueueSynced(id) {
  if (Platform.OS === 'web') {
    const item = webQueue.find((q) => q.id === id);
    if (item) item.synced = 1;
    return;
  }

  const database = await initOfflineDB();
  if (!database || database.web) return;

  await database.runAsync('UPDATE sos_queue SET synced = 1 WHERE id = ?', [id]);
}

export async function syncQueue() {
  const pending = await getPendingQueue();
  const results = [];

  for (const item of pending) {
    try {
      const payload = JSON.parse(item.payload);
      const result = await createSOS(payload);
      await markQueueSynced(item.id);
      results.push({ id: item.id, success: true, incident_id: result.incident_id });
    } catch (err) {
      console.error('Queue sync error for', item.id, err);
      results.push({ id: item.id, success: false, error: err.message });
      break;
    }
  }

  return results;
}

export async function detectConnectivityLayer() {
  const netState = await NetInfo.fetch();

  if (!netState.isConnected) {
    return 'offline';
  }

  if (netState.type === 'cellular' && netState.isConnected && !netState.isInternetReachable) {
    return 'sms';
  }

  try {
    await healthCheck();
    return 'online';
  } catch (err) {
    if (netState.type === 'cellular') return 'sms';
    return 'offline';
  }
}
