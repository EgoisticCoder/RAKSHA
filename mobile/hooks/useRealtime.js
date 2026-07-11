import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import Constants from 'expo-constants';

// Use EXPO_PUBLIC_ env vars first (works on web), then Constants (native)
const BACKEND_URL =
  process.env.EXPO_PUBLIC_BACKEND_URL ||
  Constants.expoConfig?.extra?.backendUrl ||
  'https://raksha-api-v2.onrender.com';


const MAX_BACKOFF = 30000;
const INITIAL_BACKOFF = 1000;

export function useRealtime(handlers = {}) {
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);
  const backoffRef = useRef(INITIAL_BACKOFF);
  const queuedEventsRef = useRef([]);
  const handlersRef = useRef(handlers);

  handlersRef.current = handlers;

  const flushQueuedEvents = useCallback(() => {
    const socket = socketRef.current;
    if (!socket?.connected) return;

    while (queuedEventsRef.current.length > 0) {
      const { event, data } = queuedEventsRef.current.shift();
      socket.emit(event, data);
    }
  }, []);

  const emit = useCallback((event, data) => {
    const socket = socketRef.current;
    if (socket?.connected) {
      socket.emit(event, data);
    } else {
      queuedEventsRef.current.push({ event, data });
    }
  }, []);

  const connect = useCallback(() => {
    if (socketRef.current?.connected) return;

    const socket = io(BACKEND_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      randomizationFactor: 0.5,
    });

    socket.on('connect', () => {
      setConnected(true);
      flushQueuedEvents();
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('connect_error', () => {
      setConnected(false);
    });

    socket.on('new_sos', (data) => handlersRef.current.onNewSOS?.(data));
    socket.on('sos_updated', (data) => handlersRef.current.onSOSUpdated?.(data));
    socket.on('cluster_alert', (data) => handlersRef.current.onClusterAlert?.(data));
    socket.on('resource_alert', (data) => handlersRef.current.onResourceAlert?.(data));
    socket.on('escalation', (data) => handlersRef.current.onEscalation?.(data));
    socket.on('team_location', (data) => handlersRef.current.onTeamLocation?.(data));

    socketRef.current = socket;
  }, [flushQueuedEvents]);

  useEffect(() => {
    connect();
    return () => {
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, [connect]);

  return { connected, emit };
}

export default useRealtime;
