import { useEffect, useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Platform, ScrollView, Pressable } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import RakshaMapView from '../../components/MapView';
import { getActiveSOS, normalizeIncident } from '../../services/api';
import { proxyTTS } from '../../services/api';
import { getOrFetchTTS } from '../../services/ttsCache';
import { getSarvamCode } from '../../constants/languages';
import { Audio } from 'expo-av';
import useRealtime from '../../hooks/useRealtime';

export default function AssignedScreen() {
  const { incident_id } = useLocalSearchParams();
  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [playingTTS, setPlayingTTS] = useState(false);

  const loadIncident = useCallback(async () => {
    try {
      const active = await getActiveSOS();
      const found = active.find((item) => item.sos?.incident_id === incident_id);
      setIncident(found || null);
    } catch (err) {
      console.error('loadIncident error:', err);
    } finally {
      setLoading(false);
    }
  }, [incident_id]);

  useEffect(() => {
    loadIncident();
  }, [loadIncident]);

  useRealtime({
    onSOSUpdated: (data) => {
      if (data?.sos?.incident_id === incident_id) {
        setIncident(normalizeIncident(data));
      }
    },
  });

  const soundRef = useRef(null);

  useEffect(() => {
    if (incident?.team && Platform.OS !== 'web') {
      const message = `Help is on the way. Team ${incident.team.name} has been assigned to you.`;
      getOrFetchTTS(message, getSarvamCode(incident.person?.language || 'en'), proxyTTS)
        .then(async ({ path }) => {
          if (path) {
            // Unload previous sound if any
            if (soundRef.current) {
              await soundRef.current.unloadAsync().catch(() => {});
            }
            const { sound } = await Audio.Sound.createAsync({ uri: path });
            soundRef.current = sound;
            await sound.playAsync();
          }
        })
        .catch(console.error);
    }

    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
        soundRef.current = null;
      }
    };
  }, [incident?.team]);

  const playVoiceGuide = async () => {
    const sos = incident?.sos;
    if (!sos?.ai_audio_script) return;
    setPlayingTTS(true);
    try {
      const { path } = await getOrFetchTTS(
        sos.ai_audio_script,
        getSarvamCode(incident.person?.language || 'en'),
        proxyTTS
      );
      if (path) {
        if (soundRef.current) {
          await soundRef.current.unloadAsync().catch(() => {});
        }
        const { sound } = await Audio.Sound.createAsync({ uri: path });
        soundRef.current = sound;
        await sound.playAsync();
      }
    } catch (err) {
      console.error('playVoiceGuide error:', err);
    } finally {
      setPlayingTTS(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  const sos = incident?.sos;
  const team = incident?.team;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      <View style={styles.header}>
        <Text style={styles.title}>Help Assigned</Text>
        <Text style={styles.incidentId}>{incident_id}</Text>
      </View>

      {team ? (
        <View style={styles.teamBox}>
          <Text style={styles.teamName}>{team.name}</Text>
          <Text style={styles.teamStatus}>Team is en route to your location</Text>
        </View>
      ) : (
        <View style={styles.teamBox}>
          <Text style={styles.teamStatus}>Finding nearest rescue team...</Text>
        </View>
      )}

      {/* LLaMA AI Safety Guide Card */}
      {sos?.ai_cause && (
        <View style={styles.aiCard}>
          <Text style={styles.aiHeader}>💡 LLaMA AI Safety Guide</Text>
          
          <Text style={styles.aiLabel}>Identified Cause:</Text>
          <Text style={styles.aiValue}>{sos.ai_cause}</Text>
          
          <Text style={styles.aiLabel}>Survival Action Plan:</Text>
          <Text style={styles.aiDesc}>{sos.ai_victim_instructions}</Text>
          
          {sos.ai_audio_script && (
            <Pressable
              style={[styles.playBtn, playingTTS && styles.btnDisabled]}
              disabled={playingTTS}
              onPress={playVoiceGuide}
            >
              <Text style={styles.playBtnText}>
                {playingTTS ? 'Synthesizing voice guide...' : '🔊 Play Voice Directions'}
              </Text>
            </Pressable>
          )}
        </View>
      )}

      {sos && (
        <View style={styles.mapContainer}>
          <RakshaMapView
            victimLocation={{ lat: sos.lat, lng: sos.lng }}
            zoomLevel={15}
            style={styles.map}
          />
        </View>
      )}

      <View style={styles.severityBox}>
        <Text style={styles.severityLabel}>Severity Level</Text>
        <Text style={styles.severityValue}>{sos?.severity || '—'}/5</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  scrollContent: {
    paddingBottom: 24,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    padding: 20,
    backgroundColor: '#059669',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
  },
  incidentId: {
    fontSize: 13,
    color: '#d1fae5',
    marginTop: 4,
  },
  teamBox: {
    margin: 16,
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  teamName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  teamStatus: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  aiCard: {
    margin: 16,
    marginTop: 0,
    padding: 16,
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
    borderWidth: 1,
    borderRadius: 12,
  },
  aiHeader: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1e40af',
    marginBottom: 8,
  },
  aiLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3b82f6',
    marginTop: 6,
    textTransform: 'uppercase',
  },
  aiValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1e3a8a',
    marginTop: 1,
  },
  aiDesc: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
    marginTop: 2,
    marginBottom: 10,
  },
  playBtn: {
    backgroundColor: '#2563eb',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  playBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  mapContainer: {
    height: 250,
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
  severityBox: {
    margin: 16,
    marginTop: 0,
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  severityLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  severityValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#dc2626',
  },
});
