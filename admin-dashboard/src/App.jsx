import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import {
  Activity,
  AlertTriangle,
  Send,
  RefreshCw,
  MapPin,
  CheckCircle,
  Clock,
  Shield,
  Volume2,
  Cpu,
  PhoneCall,
  User,
  LogIn,
  LogOut,
  BarChart3,
  Server,
  FileText,
  History
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'https://raksha-api-v2.onrender.com';
const API_KEY = import.meta.env.VITE_API_KEY || '';

// Custom SVG Icons for Leaflet Markers (avoids default asset loading bugs)
const victimIcon = L.divIcon({
  html: `<div style="background-color: #ef4444; width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 10px #ef4444; animation: pulse 1.5s infinite;"></div>`,
  className: 'custom-victim-marker',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

const rescuerIconAvailable = L.divIcon({
  html: `<div style="background-color: #10b981; width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 10px #10b981;"></div>`,
  className: 'custom-team-available-marker',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

const rescuerIconBusy = L.divIcon({
  html: `<div style="background-color: #3b82f6; width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 10px #3b82f6;"></div>`,
  className: 'custom-team-busy-marker',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

function deepNormalizeNeo4j(obj) {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'object' && obj.low !== undefined && obj.high !== undefined) {
    return obj.low;
  }
  if (Array.isArray(obj)) {
    return obj.map(deepNormalizeNeo4j);
  }
  if (typeof obj === 'object') {
    const res = {};
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        res[key] = deepNormalizeNeo4j(obj[key]);
      }
    }
    return res;
  }
  return obj;
}

// Helper component to center Leaflet map dynamic coords
function MapController({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, zoom || map.getZoom(), { animate: true });
    }
  }, [center, zoom, map]);
  return null;
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [systemStatus, setSystemStatus] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [teams, setTeams] = useState([]);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [error, setError] = useState(null);

  // Auth
  const [token, setToken] = useState(localStorage.getItem('raksha-token'));
  const [authView, setAuthView] = useState('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // SMS Warning Broadcast Form
  const [alertMessage, setAlertMessage] = useState('ALERT: Heavy rainfall warning issued. Seek shelter and stay connected to local broadcast frequencies.');
  const [customPhone, setCustomPhone] = useState('');
  const [smsSending, setSmsSending] = useState(false);
  const [smsSuccess, setSmsSuccess] = useState(null);

  // AI & TTS states
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [ttsSynthesizing, setTtsSynthesizing] = useState(false);
  const [playingAudioBase64, setPlayingAudioBase64] = useState(null);
  const audioPlayerRef = useRef(null);

  // New sections
  const [activeTab, setActiveTab] = useState('dashboard');
  const [analytics, setAnalytics] = useState(null);
  const [infraUsage, setInfraUsage] = useState(null);
  const [historicalClusters, setHistoricalClusters] = useState(null);

  // Map settings
  const [mapCenter, setMapCenter] = useState([26.14, 91.73]); // Default Guwahati
  const [mapZoom, setMapZoom] = useState(12);

  // Setup axios with token and API key
  useEffect(() => {
    if (API_KEY) {
      axios.defaults.headers.common['X-API-Key'] = API_KEY;
    }
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
  }, [token]);

  const loadData = useCallback(async () => {
    if (!token) return;
    try {
      setError(null);
      const [statusRes, incidentsRes, teamsRes] = await Promise.all([
        axios.get(`${API_URL}/admin/status`),
        axios.get(`${API_URL}/admin/incidents`),
        axios.get(`${API_URL}/teams`),
      ]);

      setSystemStatus(deepNormalizeNeo4j(statusRes.data));
      setIncidents(deepNormalizeNeo4j(incidentsRes.data || []));
      setTeams(deepNormalizeNeo4j(teamsRes.data || []));
    } catch (err) {
      console.error('Error fetching admin data:', err);
      setError('Unable to link with live backend server at ' + API_URL);
    } finally {
      setLoading(false);
    }
  }, [token]);

  const loadAnalytics = useCallback(async () => {
    if (!token) return;
    try {
      const [statsRes, disasterRes, teamRes] = await Promise.all([
        axios.get(`${API_URL}/admin/analytics/stats`),
        axios.get(`${API_URL}/admin/analytics/disaster-types`),
        axios.get(`${API_URL}/admin/analytics/teams`),
      ]);
      setAnalytics({
        stats: deepNormalizeNeo4j(statsRes.data),
        disasterTypes: deepNormalizeNeo4j(disasterRes.data),
        teamPerformance: deepNormalizeNeo4j(teamRes.data)
      });
    } catch (err) {
      console.error('Error loading analytics:', err);
    }
  }, [token]);

  const loadInfraUsage = useCallback(async () => {
    if (!token) return;
    try {
      const [neo4jRes, cloudinaryRes] = await Promise.all([
        axios.get(`${API_URL}/admin/infra/neo4j`),
        axios.get(`${API_URL}/admin/infra/cloudinary`),
      ]);
      setInfraUsage({
        neo4j: deepNormalizeNeo4j(neo4jRes.data),
        cloudinary: deepNormalizeNeo4j(cloudinaryRes.data)
      });
    } catch (err) {
      console.error('Error loading infra usage:', err);
    }
  }, [token]);

  const loadHistoricalClusters = useCallback(async () => {
    if (!token) return;
    try {
      const res = await axios.get(`${API_URL}/admin/historical-clusters`);
      setHistoricalClusters(deepNormalizeNeo4j(res.data));
    } catch (err) {
      console.error('Error loading historical clusters:', err);
    }
  }, [token]);

  useEffect(() => {
    if (token && activeTab === 'dashboard') {
      loadData();
    }
    if (token && activeTab === 'analytics') {
      loadAnalytics();
    }
    if (token && activeTab === 'infra') {
      loadInfraUsage();
    }
    if (token && activeTab === 'history') {
      loadHistoricalClusters();
    }
  }, [token, activeTab, loadData, loadAnalytics, loadInfraUsage, loadHistoricalClusters]);

  useEffect(() => {
    if (!token) return;

    // Hook Socket notifications for live dashboard sync
    const socket = io(API_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
    });

    socket.on('connect', () => console.log('Socket link established'));
    socket.on('new_sos', () => loadData());
    socket.on('sos_updated', () => loadData());
    socket.on('cluster_alert', () => loadData());
    socket.on('team_location', () => loadData());
    socket.on('team_status', () => loadData());

    return () => {
      socket.disconnect();
    };
  }, [token, loadData]);

  // Sync selected incident details when list reload updates
  useEffect(() => {
    if (selectedIncident) {
      const fresh = incidents.find(
        (i) => i.sos?.incident_id === selectedIncident.sos?.incident_id
      );
      if (fresh) setSelectedIncident(fresh);
    }
  }, [incidents, selectedIncident]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await axios.post(`${API_URL}/auth/login`, { username: authEmail, password: authPassword });
      setToken(res.data.token);
      localStorage.setItem('raksha-token', res.data.token);
      setAuthView('dashboard');
    } catch (err) {
      console.error('Login failed:', err);
      setError('Login failed. Please check your credentials.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      await axios.post(`${API_URL}/auth/register`, { username: authName, password: authPassword, role: 'admin' });
      setAuthView('login');
    } catch (err) {
      console.error('Registration failed:', err);
      setError('Registration failed. Please try again.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setToken(null);
    localStorage.removeItem('raksha-token');
    delete axios.defaults.headers.common['Authorization'];
  };

  const handleSendAlert = async () => {
    if (!alertMessage.trim()) return;
    setSmsSending(true);
    setSmsSuccess(null);
    try {
      const res = await axios.post(`${API_URL}/sms/send-alert`, {
        message: alertMessage,
        phone: customPhone,
      });
      if (res.data.success) {
        setSmsSuccess('Twilio broadcast alert dispatched successfully.');
        setTimeout(() => setSmsSuccess(null), 5000);
      } else {
        setError('Twilio warning dispatch failed: ' + (res.data.reason || 'Unknown error'));
      }
    } catch (err) {
      console.error(err);
      setError('Connection failure while invoking Twilio SMS REST client.');
    } finally {
      setSmsSending(false);
    }
  };

  const handleDispatch = async (incidentId, teamId) => {
    if (!teamId) return;
    try {
      await axios.post(`${API_URL}/teams/assign`, { incident_id: incidentId, team_id: teamId });
      loadData();
    } catch (err) {
      console.error(err);
      setError('Reroute dispatch failed.');
    }
  };

  const handleResolve = async (incidentId) => {
    try {
      await axios.post(`${API_URL}/sos/${incidentId}/resolve`);
      loadData();
    } catch (err) {
      console.error(err);
      setError('Resolve incident query failed.');
    }
  };

  const handleEscalate = async (incidentId) => {
    try {
      await axios.post(`${API_URL}/sos/${incidentId}/escalate`);
      loadData();
    } catch (err) {
      console.error(err);
      setError('Escalate incident query failed.');
    }
  };

  const handleRunAIAnalysis = async (incidentId) => {
    setAiAnalyzing(true);
    setError(null);
    try {
      const res = await axios.post(`${API_URL}/admin/analyze-sos`, { incidentId });
      if (res.data.success) {
        loadData();
        if (res.data.audio) {
          setPlayingAudioBase64(res.data.audio);
        }
      }
    } catch (err) {
      console.error(err);
      setError('LLaMA Vision AI model failed to diagnose the incident.');
    } finally {
      setAiAnalyzing(false);
    }
  };

  const handlePlayTTS = async (text, language) => {
    setTtsSynthesizing(true);
    try {
      const res = await axios.post(`${API_URL}/admin/tts`, { text, language });
      if (res.data.audio) {
        setPlayingAudioBase64(res.data.audio);
      }
    } catch (err) {
      console.error(err);
      setError('Sarvam TTS voice synthesis failed.');
    } finally {
      setTtsSynthesizing(false);
    }
  };

  const handleExportCAP = async (incidentId) => {
    try {
      const res = await axios.get(`${API_URL}/admin/cap/${incidentId}`);
      const dataStr = JSON.stringify(res.data, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `cap-alert-${incidentId}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      setError('CAP export failed.');
    }
  };

  useEffect(() => {
    if (playingAudioBase64) {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
      const audioUrl = `data:audio/wav;base64,${playingAudioBase64}`;
      audioPlayerRef.current = new Audio(audioUrl);
      audioPlayerRef.current.play().catch((err) => {
        console.error('Audio play error:', err);
      });
    }
  }, [playingAudioBase64]);

  const selectIncidentOnMap = (item) => {
    setSelectedIncident(item);
    if (item.sos?.lat && item.sos?.lng) {
      setMapCenter([item.sos.lat, item.sos.lng]);
      setMapZoom(15);
    }
  };

  // Filters
  const filteredIncidents = incidents.filter((item) => {
    if (statusFilter === 'all') return true;
    return item.sos?.status === statusFilter;
  });

  const smsFallbackLog = incidents.filter((item) => item.sos?.channel === 'sms');

  // Auth view
  if (!token) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-100 font-sans">
        <div className="bg-slate-900 border border-slate-800 p-8 rounded-2xl w-full max-w-md">
          <div className="flex items-center gap-3 mb-6">
            <Shield className="w-10 h-10 text-indigo-400" />
            <div>
              <h1 className="text-2xl font-black tracking-wider text-indigo-400">RAKSHA ADMIN</h1>
              <p className="text-slate-400 text-sm">Disaster Response Coordination</p>
            </div>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500 text-red-400 p-3 rounded-lg mb-4 text-sm font-medium">
              {error}
            </div>
          )}

          <div className="flex gap-2 mb-6">
            <button
              onClick={() => setAuthView('login')}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition ${
                authView === 'login'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
              }`}
            >
              Login
            </button>
            <button
              onClick={() => setAuthView('register')}
              className={`flex-1 py-2 rounded-lg text-sm font-semibold transition ${
                authView === 'register'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
              }`}
            >
              Register
            </button>
          </div>

          {authView === 'login' ? (
            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <div>
                <label className="text-slate-400 text-xs uppercase font-bold block mb-1">Username</label>
                <input
                  type="text"
                  placeholder="admin_ops"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  required
                  className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg outline-none text-slate-200"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs uppercase font-bold block mb-1">Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  required
                  className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg outline-none text-slate-200"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold py-2.5 rounded-lg transition flex items-center justify-center gap-2"
              >
                {authLoading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    Login
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="flex flex-col gap-4">
              <div>
                <label className="text-slate-400 text-xs uppercase font-bold block mb-1">Username</label>
                <input
                  type="text"
                  placeholder="admin_ops"
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  required
                  className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg outline-none text-slate-200"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs uppercase font-bold block mb-1">Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  required
                  className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg outline-none text-slate-200"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold py-2.5 rounded-lg transition flex items-center justify-center gap-2"
              >
                {authLoading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <User className="w-4 h-4" />
                    Register
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (loading && activeTab === 'dashboard') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-100 font-sans">
        <RefreshCw className="w-12 h-12 text-indigo-400 animate-spin mb-4" />
        <p className="text-slate-400">Loading premium admin operations console...</p>
      </div>
    );
  }

  const metrics = systemStatus?.metrics || {};
  const channelStats = systemStatus?.channelStats || {};
  const agents = systemStatus?.agents || {};

  const isSmsActive = channelStats.sms > 0;
  const isOfflineActive = channelStats.offline > 0;
  let activeTier = 'Tier 0 — Online';
  let tierColor = 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
  let pulseColor = 'bg-emerald-500';

  if (isOfflineActive) {
    activeTier = 'Tier 4 — Local Storage Fallback';
    tierColor = 'text-red-400 border-red-500/30 bg-red-500/10';
    pulseColor = 'bg-red-500';
  } else if (isSmsActive) {
    activeTier = 'Tier 2 — Twilio SMS Fallback';
    tierColor = 'text-amber-400 border-amber-500/30 bg-amber-500/10';
    pulseColor = 'bg-amber-500';
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      {/* CSS animations block */}
      <style>{`
        @keyframes pulse {
          0% { transform: scale(0.9); opacity: 0.8; }
          50% { transform: scale(1.2); opacity: 1; }
          100% { transform: scale(0.9); opacity: 0.8; }
        }
        .leaflet-container {
          background-color: #0f172a !important;
          border-radius: 8px;
        }
      `}</style>

      {/* Top Navigation */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3">
            <Shield className="w-8 h-8 text-indigo-400" />
            <div>
              <h1 className="text-xl font-black tracking-wider text-indigo-400">RAKSHA ADMIN</h1>
              <p className="text-slate-400 text-xs">Disaster Response Coordination & Intelligence</p>
            </div>
          </div>
          
          <div className="flex gap-2 overflow-x-auto pb-1">
            {[
              { id: 'dashboard', icon: <MapPin className="w-4 h-4" />, label: 'Dashboard' },
              { id: 'analytics', icon: <BarChart3 className="w-4 h-4" />, label: 'Analytics' },
              { id: 'infra', icon: <Server className="w-4 h-4" />, label: 'Infra' },
              { id: 'history', icon: <History className="w-4 h-4" />, label: 'History' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 text-[10px] font-black uppercase px-3 py-2 rounded-lg border transition shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-800 text-slate-400 border-slate-800 hover:text-slate-300 hover:bg-slate-700'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-2 rounded-lg text-xs font-semibold transition text-slate-300"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </header>

      <div className="p-6">
        {error && (
          <div className="bg-red-500/15 border border-red-500 text-red-400 p-3 rounded-lg font-medium text-sm mb-6">
            ⚠️ {error}
          </div>
        )}

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <>
            {/* Top Banner */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 border border-slate-800 p-5 rounded-2xl mb-6">
              <div className="flex items-center gap-4">
                <div className={`flex items-center gap-3 border px-4 py-2 rounded-xl text-sm font-bold ${tierColor}`}>
                  <span className={`w-3 h-3 rounded-full animate-ping ${pulseColor}`} />
                  {activeTier}
                </div>
              </div>

              <button
                onClick={loadData}
                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-2 rounded-lg text-xs font-semibold transition"
              >
                <RefreshCw className="w-4 h-4" />
                Sync Metrics
              </button>
            </div>

            {/* METRICS ROW */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
              {[
                { label: 'Total Cases', value: metrics.totalCases || 0, color: 'text-indigo-400' },
                { label: 'Open SOS', value: metrics.openCases || 0, color: 'text-red-400' },
                { label: 'Escalated', value: metrics.escalatedCases || 0, color: 'text-amber-400' },
                { label: 'Resolved %', value: metrics.totalCases ? Math.round(((metrics.resolvedCases || 0) / metrics.totalCases) * 100) + '%' : '0%', color: 'text-emerald-400' },
                { label: 'Active Teams', value: metrics.activeRescuers || 0, color: 'text-sky-400' },
                { label: 'Available Units', value: metrics.availableRescuers || 0, color: 'text-emerald-400' },
              ].map((stat, i) => (
                <div key={i} className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col justify-between">
                  <span className="text-slate-400 text-xs uppercase font-bold tracking-wider">{stat.label}</span>
                  <span className={`text-2xl font-black mt-2 ${stat.color}`}>{stat.value}</span>
                </div>
              ))}
            </div>

            {/* MAIN CONTENT SECTION: Map & sidebar */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
              {/* Leaflet Live Map Card */}
              <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col gap-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-bold flex items-center gap-2"><MapPin className="text-indigo-400" /> LIVE OPERATIONS AREA</h2>
                  <span className="text-slate-400 text-xs">Left-click any pin to inspect details</span>
                </div>

                <div className="h-[450px] relative w-full rounded-lg overflow-hidden border border-slate-800">
                  <MapContainer
                    center={mapCenter}
                    zoom={mapZoom}
                    scrollWheelZoom={true}
                    style={{ width: '100%', height: '100%' }}
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                      url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                    />
                    <MapController center={mapCenter} zoom={mapZoom} />

                    {/* SOS Incident Pins (Victims) */}
                    {incidents.map((item) => {
                      const s = item.sos;
                      if (!s?.lat || !s?.lng) return null;
                      return (
                        <Marker
                          key={s.incident_id}
                          position={[s.lat, s.lng]}
                          icon={victimIcon}
                          eventHandlers={{
                            click: () => selectIncidentOnMap(item),
                          }}
                        >
                          <Popup className="custom-leaflet-popup">
                            <div className="text-slate-900 font-sans text-xs">
                              <strong className="block text-red-600 font-bold uppercase">{s.incident_id}</strong>
                              <span className="block mt-1">Severity: Level {s.severity}/5</span>
                              <span className="block">Cause: {s.ai_cause || 'Awaiting analysis'}</span>
                              <span className="block font-medium italic mt-1">"{s.condition_text}"</span>
                            </div>
                          </Popup>
                        </Marker>
                      );
                    })}

                    {/* Rescuer Team Pins (Evacuators) */}
                    {teams.map((item) => {
                      const t = item.team;
                      if (!t?.lat || !t?.lng) return null;
                      return (
                        <Marker
                          key={t.id}
                          position={[t.lat, t.lng]}
                          icon={t.status === 'available' ? rescuerIconAvailable : rescuerIconBusy}
                        >
                          <Popup>
                            <div className="text-slate-900 font-sans text-xs">
                              <strong className="block text-indigo-600">🚨 {t.name}</strong>
                              <span className="block mt-0.5 text-slate-500 capitalize">Status: {t.status}</span>
                            </div>
                          </Popup>
                        </Marker>
                      );
                    })}
                  </MapContainer>
                </div>
              </div>

              {/* INCIDENT INSPECTOR SIDEBAR */}
              <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col justify-between min-h-[450px]">
                {selectedIncident ? (
                  <div className="flex flex-col gap-4 flex-1 overflow-y-auto pr-1">
                    <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                      <div>
                        <h3 className="text-md font-black text-indigo-400 uppercase">{selectedIncident.sos?.incident_id}</h3>
                        <span className="text-slate-400 text-xs">Type: {selectedIncident.sos?.disaster_type || 'Unknown'} | Channel: {selectedIncident.sos?.channel}</span>
                      </div>
                      <span className={`text-xs font-bold uppercase px-2.5 py-1 rounded-md ${
                        selectedIncident.sos?.status === 'resolved' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' :
                        selectedIncident.sos?.status === 'open' ? 'bg-red-500/10 text-red-400 border border-red-500/30' :
                        'bg-sky-500/10 text-sky-400 border border-sky-500/30'
                      }`}>
                        {selectedIncident.sos?.status}
                      </span>
                    </div>

                    {/* Coordinates and info */}
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                        <span className="text-slate-400 block uppercase font-bold text-[10px]">SEVERITY</span>
                        <span className="text-sm font-black text-red-400 mt-1 block">Level {selectedIncident.sos?.severity}/5</span>
                      </div>
                      <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                        <span className="text-slate-400 block uppercase font-bold text-[10px]">VICTIM</span>
                        <span className="text-sm font-black text-slate-200 mt-1 block">{selectedIncident.person?.name || 'Citizen'}</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-400 text-xs uppercase font-bold">Emergency Statement</span>
                      <p className="bg-slate-950 border border-slate-800 p-3 rounded-lg text-slate-300 text-xs italic mt-1.5 leading-relaxed">
                        "{selectedIncident.sos?.condition_text || 'No text description available.'}"
                      </p>
                    </div>

                    {selectedIncident.sos?.photo_url && (
                      <div>
                        <span className="text-slate-400 text-xs uppercase font-bold">Evidence Photo</span>
                        <img
                          src={selectedIncident.sos.photo_url}
                          alt="SOS Evidence"
                          className="w-full h-36 object-cover rounded-lg mt-1.5 border border-slate-800"
                        />
                      </div>
                    )}

                    {/* LLaMA AI Assistance Panel */}
                    <div className="bg-slate-950 border border-slate-800 p-4 rounded-lg flex flex-col gap-3">
                      <div className="flex justify-between items-center">
                        <span className="text-indigo-400 text-xs font-black uppercase flex items-center gap-1.5">
                          <Cpu className="w-3.5 h-3.5" /> LLaMA AI Emergency Assist
                        </span>
                        {!selectedIncident.sos?.ai_cause && (
                          <button
                            onClick={() => handleRunAIAnalysis(selectedIncident.sos?.incident_id)}
                            disabled={aiAnalyzing}
                            className="text-[10px] bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold px-2 py-1 rounded"
                          >
                            {aiAnalyzing ? 'Running...' : 'Run Diagnostics'}
                          </button>
                        )}
                      </div>

                      {selectedIncident.sos?.ai_cause ? (
                        <div className="flex flex-col gap-3 text-xs leading-relaxed">
                          <div>
                            <strong className="text-slate-400 block text-[10px] uppercase font-bold">Identified Cause:</strong>
                            <span className="text-indigo-300 font-bold mt-0.5 block">{selectedIncident.sos.ai_cause}</span>
                          </div>

                          <div>
                            <strong className="text-slate-400 block text-[10px] uppercase font-bold">Instructions for Rescuers:</strong>
                            <p className="text-slate-300 text-[11px] mt-0.5">{selectedIncident.sos.ai_evacuator_instructions}</p>
                          </div>

                          <div className="border-t border-slate-900 pt-2.5">
                            <strong className="text-slate-400 block text-[10px] uppercase font-bold">Calming Guide for Victim:</strong>
                            <p className="text-slate-300 text-[11px] mt-0.5">{selectedIncident.sos.ai_victim_instructions}</p>
                          </div>

                          {selectedIncident.sos.ai_audio_script && (
                            <div className="flex items-center justify-between bg-slate-900/60 p-2 rounded-lg mt-1 border border-slate-900">
                              <span className="text-slate-400 text-[10px] italic truncate mr-2 font-medium">
                                "{selectedIncident.sos.ai_audio_script}"
                              </span>
                              <button
                                onClick={() => handlePlayTTS(selectedIncident.sos.ai_audio_script, selectedIncident.sos.language || 'en')}
                                disabled={ttsSynthesizing}
                                className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white p-1.5 rounded-lg flex items-center justify-center shrink-0"
                                title="Synthesize and play audio alert"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-500 text-xs italic">AI safety analysis not yet triggered. Click diagnostics to invoke.</span>
                      )}
                    </div>

                    {/* Reroute Dispatch Form */}
                    {selectedIncident.sos?.status !== 'resolved' && (
                      <div className="border-t border-slate-800 pt-3">
                        <label className="text-slate-400 text-xs font-bold uppercase block mb-1">Reroute Dispatch Unit</label>
                        <select
                          onChange={(e) => handleDispatch(selectedIncident.sos?.incident_id, e.target.value)}
                          value={selectedIncident.team?.id || ''}
                          className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg text-xs text-slate-200 outline-none mb-2"
                        >
                          <option value="">-- Select Rescuer Team --</option>
                          {teams.map((t) => (
                            <option key={t.team.id} value={t.team.id}>
                              {t.team.name} ({t.team.status})
                            </option>
                          ))}
                        </select>
                        
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEscalate(selectedIncident.sos?.incident_id)}
                            className="flex-1 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs py-2 rounded-lg transition"
                          >
                            Escalate
                          </button>
                          <button
                            onClick={() => handleExportCAP(selectedIncident.sos?.incident_id)}
                            className="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs py-2 rounded-lg transition flex items-center justify-center gap-1"
                          >
                            <FileText className="w-3 h-3" />
                            Export CAP
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-500 text-xs">
                    <Shield className="w-8 h-8 text-slate-700 mb-2" />
                    <span>Select an SOS incident pin on the map or from the list below to trigger operations.</span>
                  </div>
                )}

                {/* Resolve bottom button */}
                {selectedIncident?.sos?.status !== 'resolved' && selectedIncident?.sos?.incident_id && (
                  <button
                    onClick={() => handleResolve(selectedIncident.sos?.incident_id)}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2.5 rounded-lg transition mt-4"
                  >
                    Mark Incident Resolved
                  </button>
                )}
              </div>
            </div>

            {/* BOTTOM LAYOUT: Incident Table, Agent Heartbeats, and Alerts Console */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* SOS Cases Log List */}
              <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-5 rounded-2xl flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                  <div>
                    <h2 className="text-lg font-bold">SOS EMERGENCY LOGS</h2>
                    <span className="text-slate-400 text-xs">Recent rescue logs (click rows to inspect details on map)</span>
                  </div>

                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {['all', 'open', 'assigned', 'resolved', 'escalated'].map((f) => (
                      <button
                        key={f}
                        onClick={() => setStatusFilter(f)}
                        className={`text-[10px] font-black uppercase px-2.5 py-1.5 rounded-md border transition shrink-0 ${
                          statusFilter === f
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-800 text-slate-400 border-slate-800 hover:text-slate-300'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto border border-slate-800 rounded-lg max-h-72">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                        <th className="p-3 uppercase font-bold">Incident ID</th>
                        <th className="p-3 uppercase font-bold">Channel</th>
                        <th className="p-3 uppercase font-bold">Severity</th>
                        <th className="p-3 uppercase font-bold">Description</th>
                        <th className="p-3 uppercase font-bold">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredIncidents.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-6 text-center text-slate-500 italic">No incidents match the status criteria.</td>
                        </tr>
                      ) : (
                        filteredIncidents.map((item) => {
                          const s = item.sos || {};
                          let statusColor = 'text-red-400 font-bold';
                          if (s.status === 'resolved') statusColor = 'text-emerald-400 font-bold';
                          if (s.status === 'assigned') statusColor = 'text-sky-400 font-bold';
                          if (s.status === 'escalated') statusColor = 'text-amber-400 font-bold';

                          return (
                            <tr
                              key={s.incident_id}
                              onClick={() => selectIncidentOnMap(item)}
                              className={`border-b border-slate-800 hover:bg-slate-800/40 cursor-pointer transition ${
                                selectedIncident?.sos?.incident_id === s.incident_id ? 'bg-indigo-950/20' : ''
                              }`}
                            >
                              <td className="p-3 font-bold text-slate-300">{s.incident_id}</td>
                              <td className="p-3 uppercase">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                                  s.channel === 'sms' ? 'bg-amber-500/10 text-amber-400' :
                                  s.channel === 'ble' ? 'bg-purple-500/10 text-purple-400' :
                                  s.channel === 'offline' ? 'bg-red-500/10 text-red-400' :
                                  'bg-sky-500/10 text-sky-400'
                                }`}>
                                  {s.channel}
                                </span>
                              </td>
                              <td className="p-3 font-semibold">Level {s.severity}/5</td>
                              <td className="p-3 text-slate-400 truncate max-w-xs">{s.condition_text || '—'}</td>
                              <td className={`p-3 uppercase ${statusColor}`}>{s.status}</td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* RIGHT BAR: Agents status and SMS Broadcaster */}
              <div className="flex flex-col gap-6">
                {/* Agent status */}
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                  <h2 className="text-lg font-bold flex items-center gap-2 mb-3"><Activity className="w-5 h-5 text-indigo-400" /> BACKGROUND AGENTS</h2>
                  <div className="flex flex-col gap-3">
                    {Object.entries(agents || {}).map(([name, agent]) => {
                      let statusBadge = 'bg-slate-800 text-slate-400 border border-slate-700';
                      if (agent.status === 'success') statusBadge = 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30';
                      if (agent.status === 'failed') statusBadge = 'bg-red-500/10 text-red-400 border border-red-500/30';
                      if (agent.status === 'running') statusBadge = 'bg-sky-500/10 text-sky-400 border border-sky-500/30';

                      return (
                        <div key={name} className="bg-slate-950 border border-slate-800 p-3 rounded-lg flex items-center justify-between text-xs">
                          <div>
                            <strong className="text-slate-300 block capitalize">{name.replace('Agent', ' Agent')}</strong>
                            <span className="text-[10px] text-slate-500 block mt-0.5">Last Run: {agent.lastRun ? new Date(agent.lastRun).toLocaleTimeString() : 'never'}</span>
                          </div>
                          <span className={`px-2 py-0.5 rounded uppercase font-bold text-[10px] border ${statusBadge}`}>
                            {agent.status}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Twilio SMS Alert panel */}
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
                  <h2 className="text-lg font-bold flex items-center gap-2 mb-3"><Send className="w-5 h-5 text-indigo-400" /> BROADCAST WARNINGS</h2>

                  <div className="flex flex-col gap-3 text-xs">
                    <div>
                      <label className="text-slate-400 block font-bold mb-1 uppercase text-[10px]">Supervisor Target Phone (Optional)</label>
                      <input
                        type="text"
                        placeholder="Defaults to system phone (+919163547010)..."
                        value={customPhone}
                        onChange={(e) => setCustomPhone(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-lg outline-none text-slate-200"
                      />
                    </div>

                    <div>
                      <label className="text-slate-400 block font-bold mb-1 uppercase text-[10px]">Warning Message Body</label>
                      <textarea
                        rows={3}
                        value={alertMessage}
                        onChange={(e) => setAlertMessage(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 p-3 rounded-lg outline-none text-slate-200 resize-none leading-relaxed"
                      />
                    </div>

                    {smsSuccess && (
                      <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-3 rounded-lg font-bold">
                        ✅ {smsSuccess}
                      </div>
                    )}

                    <button
                      onClick={handleSendAlert}
                      disabled={smsSending}
                      className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold py-2.5 rounded-lg transition flex items-center justify-center gap-2"
                    >
                      {smsSending ? <RefreshCw className="w-4 h-4 animate-spin" /> : 'Send Twilio SMS Alert'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* SMS AUDIT LOGS */}
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl mt-6">
              <h2 className="text-lg font-bold flex items-center gap-2 mb-3"><PhoneCall className="w-5 h-5 text-indigo-400" /> TWILIO SMS FALLBACK LOGS</h2>
              <div className="overflow-x-auto border border-slate-800 rounded-lg">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                      <th className="p-3 uppercase font-bold">Incident ID</th>
                      <th className="p-3 uppercase font-bold">Origin Phone</th>
                      <th className="p-3 uppercase font-bold">Severity</th>
                      <th className="p-3 uppercase font-bold">Message Content</th>
                      <th className="p-3 uppercase font-bold">Date Received</th>
                    </tr>
                  </thead>
                  <tbody>
                    {smsFallbackLog.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-6 text-center text-slate-500 italic">No SMS fallback log instances captured.</td>
                      </tr>
                    ) : (
                      smsFallbackLog.map((item) => (
                        <tr key={item.sos.incident_id} className="border-b border-slate-800 bg-slate-900/40">
                          <td className="p-3 font-bold text-slate-300">{item.sos.incident_id}</td>
                          <td className="p-3 text-emerald-400 font-semibold">{item.person?.phone || '—'}</td>
                          <td className="p-3">Level {item.sos.severity}/5</td>
                          <td className="p-3 text-slate-400">{item.sos.condition_text || '—'}</td>
                          <td className="p-3 text-slate-500">
                            {item.sos.created_at ? new Date(item.sos.created_at).toLocaleString() : '—'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && (
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
            <h2 className="text-lg font-bold flex items-center gap-2 mb-6">
              <BarChart3 className="w-5 h-5 text-indigo-400" />
              POST-INCIDENT ANALYTICS
            </h2>

            {!analytics ? (
              <div className="flex items-center justify-center py-12 text-slate-400">
                <RefreshCw className="w-6 h-6 animate-spin mr-2" />
                Loading analytics...
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Overview Stats */}
                <div className="md:col-span-3 bg-slate-950 border border-slate-800 p-4 rounded-xl">
                  <h3 className="text-sm font-bold text-slate-300 mb-3 uppercase tracking-wider">Overview</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                    {[
                      { label: 'Total Incidents', value: analytics.stats.totalIncidents, color: 'text-indigo-400' },
                      { label: 'Resolved', value: analytics.stats.resolvedIncidents, color: 'text-emerald-400' },
                      { label: 'Avg Response Time', value: `${analytics.stats.averageResponseTime?.toFixed(1) || 0} mins`, color: 'text-sky-400' },
                      { label: 'Avg Resolution Time', value: `${analytics.stats.averageResolutionTime?.toFixed(1) || 0} mins`, color: 'text-amber-400' }
                    ].map((stat, i) => (
                      <div key={i}>
                        <span className="text-slate-500 block">{stat.label}</span>
                        <span className={`text-2xl font-black ${stat.color}`}>{stat.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Disaster Types Breakdown */}
                <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl">
                  <h3 className="text-sm font-bold text-slate-300 mb-3 uppercase tracking-wider">Disaster Type Breakdown</h3>
                  <div className="space-y-3 text-xs">
                    {analytics.disasterTypes.map((type, i) => (
                      <div key={i} className="flex items-center justify-between">
                        <span className="text-slate-400 capitalize">{type.disasterType || 'Unknown'}</span>
                        <div className="flex items-center gap-2">
                          <div className="w-24 bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div 
                              className="bg-indigo-500 h-full"
                              style={{ width: `${(type.count / (analytics.disasterTypes[0]?.count || 1)) * 100}%` }}
                            ></div>
                          </div>
                          <span className="text-slate-300 font-bold w-8">{type.count}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Team Performance */}
                <div className="md:col-span-2 bg-slate-950 border border-slate-800 p-4 rounded-xl">
                  <h3 className="text-sm font-bold text-slate-300 mb-3 uppercase tracking-wider">Team Performance</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="text-slate-500 border-b border-slate-800">
                          <th className="text-left py-2">Team</th>
                          <th className="text-left py-2">Incidents Handled</th>
                          <th className="text-left py-2">Avg Response</th>
                          <th className="text-left py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="text-slate-300">
                        {analytics.teamPerformance.map((team, i) => (
                          <tr key={i} className="border-b border-slate-800/50">
                            <td className="py-2 font-semibold">{team.teamName}</td>
                            <td className="py-2">{team.incidentsHandled}</td>
                            <td className="py-2">{team.averageResponseTime?.toFixed(1) || 0} mins</td>
                            <td className={`py-2 capitalize ${team.status === 'available' ? 'text-emerald-400' : 'text-sky-400'}`}>
                              {team.status}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Infra Tab */}
        {activeTab === 'infra' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
              <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
                <Server className="w-5 h-5 text-indigo-400" />
                Neo4j AuraDB Usage
              </h2>
              {!infraUsage ? (
                <div className="flex items-center justify-center py-8 text-slate-400">
                  <RefreshCw className="w-5 h-5 animate-spin mr-2" />
                  Loading...
                </div>
              ) : infraUsage.neo4j.error ? (
                <div className="text-red-400 text-sm">{infraUsage.neo4j.error}</div>
              ) : (
                <div className="space-y-4 text-xs">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">Nodes</span>
                      <span className="text-slate-300 font-bold">{infraUsage.neo4j.nodeCount} / {infraUsage.neo4j.limits.nodes}</span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-indigo-500 h-full transition-all"
                        style={{ width: `${infraUsage.neo4j.nodeUsagePercent}%` }}
                      ></div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-400">Relationships</span>
                      <span className="text-slate-300 font-bold">{infraUsage.neo4j.relCount} / {infraUsage.neo4j.limits.relationships}</span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-emerald-500 h-full transition-all"
                        style={{ width: `${infraUsage.neo4j.relUsagePercent}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
              <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
                <Server className="w-5 h-5 text-indigo-400" />
                Cloudinary Usage
              </h2>
              {!infraUsage ? (
                <div className="flex items-center justify-center py-8 text-slate-400">
                  <RefreshCw className="w-5 h-5 animate-spin mr-2" />
                  Loading...
                </div>
              ) : infraUsage.cloudinary.error ? (
                <div className="text-red-400 text-sm">{infraUsage.cloudinary.error}</div>
              ) : (
                <div className="space-y-3 text-xs">
                  <p className="text-slate-400">Cloudinary free tier monitoring configured.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl">
            <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
              <History className="w-5 h-5 text-indigo-400" />
              HISTORICAL CLUSTERS
            </h2>
            {!historicalClusters ? (
              <div className="flex items-center justify-center py-12 text-slate-400">
                <RefreshCw className="w-6 h-6 animate-spin mr-2" />
                Loading historical clusters...
              </div>
            ) : historicalClusters.length === 0 ? (
              <div className="text-slate-400 text-sm">No historical clusters found.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {historicalClusters.map((cluster, i) => (
                  <div key={i} className="bg-slate-950 border border-slate-800 p-4 rounded-xl">
                    <div className="text-sm font-bold text-slate-300 mb-2">Cluster {i + 1}</div>
                    <div className="text-xs text-slate-400 space-y-1">
                      <p>Center: {cluster.centerLat?.toFixed(4)}, {cluster.centerLng?.toFixed(4)}</p>
                      <p>Incidents: {cluster.incidentCount}</p>
                      <p>Radius: {cluster.radiusKm?.toFixed(1)} km</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
