import axios from 'axios';
import Constants from 'expo-constants';

// Use EXPO_PUBLIC_ env vars first (works on web), then Constants (native)
const BACKEND_URL =
  process.env.EXPO_PUBLIC_BACKEND_URL ||
  Constants.expoConfig?.extra?.backendUrl ||
  'https://raksha-api-v2.onrender.com';

const API_KEY =
  process.env.EXPO_PUBLIC_API_KEY ||
  Constants.expoConfig?.extra?.apiKey ||
  '';


const client = axios.create({
  baseURL: BACKEND_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    ...(API_KEY ? { 'X-API-Key': API_KEY } : {}),
  },
});

export async function healthCheck() {
  const response = await client.get('/health', { timeout: 5000 });
  return response.data;
}

export async function createSOS(payload, photoUri = null) {
  try {
    if (photoUri) {
      const formData = new FormData();
      Object.entries(payload).forEach(([key, value]) => {
        formData.append(key, String(value));
      });
      formData.append('photo', {
        uri: photoUri,
        type: 'image/jpeg',
        name: 'sos.jpg',
      });
      const response = await client.post('/sos', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    }

    const response = await client.post('/sos', payload);
    return response.data;
  } catch (err) {
    if (err.response) {
      console.error('[API] createSOS error response:', err.response.status, JSON.stringify(err.response.data));
    }
    throw err;
  }
}

export function deepNormalizeNeo4j(obj) {
  if (obj === null || obj === undefined) return obj;

  if (typeof obj === 'object') {
    if (typeof obj.low === 'number' && typeof obj.high === 'number') {
      return obj.low;
    }

    if (Array.isArray(obj)) {
      return obj.map(deepNormalizeNeo4j);
    }

    const normalized = {};
    for (const key of Object.keys(obj)) {
      normalized[key] = deepNormalizeNeo4j(obj[key]);
    }
    return normalized;
  }

  return obj;
}

export const normalizeIncident = deepNormalizeNeo4j;

export async function getActiveSOS() {
  const response = await client.get('/sos/active');
  return (response.data || []).map(normalizeIncident);
}

export async function resolveSOS(incidentId) {
  const response = await client.post(`/sos/${incidentId}/resolve`);
  return response.data;
}

export async function assignTeam(incidentId, teamId) {
  const response = await client.post(`/sos/${incidentId}/assign`, { team_id: teamId });
  return response.data;
}

export async function updateTeamLocation(teamId, lat, lng) {
  const response = await client.post('/sos/team-location', {
    team_id: teamId,
    lat,
    lng,
  });
  return response.data;
}

export async function getTeams() {
  const response = await client.get('/teams');
  return response.data;
}

export async function registerTeamToken(teamId, pushToken) {
  const response = await client.post('/teams/register-token', {
    team_id: teamId,
    push_token: pushToken,
  });
  return response.data;
}

export async function proxySTT(audioBase64, languageCode = 'hi-IN') {
  const response = await client.post('/sarvam/stt', {
    audio: audioBase64,
    language_code: languageCode,
  });
  return response.data;
}

export async function proxyTTS(text, languageCode = 'hi-IN') {
  const response = await client.post('/sarvam/tts', {
    text,
    language_code: languageCode,
  });
  return response.data;
}

export async function getAdminStatus() {
  const response = await client.get('/admin/status');
  return response.data;
}

export async function getAdminIncidents() {
  const response = await client.get('/admin/incidents');
  return (response.data || []).map(normalizeIncident);
}

export async function sendSupervisorAlert(message, phone = '') {
  const response = await client.post('/sms/send-alert', { message, phone });
  return response.data;
}

export { BACKEND_URL, client };
