import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  TextInput,
  Modal,
  RefreshControl,
  Image,
  Platform,
} from 'react-native';
import { getAdminStatus, getAdminIncidents, sendSupervisorAlert, getTeams, assignTeam, resolveSOS } from '../../services/api';
import useRealtime from '../../hooks/useRealtime';

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [systemStatus, setSystemStatus] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [teams, setTeams] = useState([]);
  const [error, setError] = useState(null);

  // Filter state
  const [statusFilter, setStatusFilter] = useState('all');

  // SMS alert state
  const [alertMessage, setAlertMessage] = useState('ALERT: Severe weather warning issued for Guwahati area. Seek high ground.');
  const [customPhone, setCustomPhone] = useState('');
  const [smsSending, setSmsSending] = useState(false);
  const [smsSuccess, setSmsSuccess] = useState(null);

  // Detail Modal state
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [assigningTeamId, setAssigningTeamId] = useState('');
  const [actionProcessing, setActionProcessing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const [statusData, incidentsData, teamsData] = await Promise.all([
        getAdminStatus(),
        getAdminIncidents(),
        getTeams(),
      ]);
      setSystemStatus(statusData);
      setIncidents(incidentsData);
      setTeams(teamsData);
    } catch (err) {
      console.error('Failed to load admin dashboard data:', err);
      setError('Failed to fetch real-time dashboard data from backend server.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Connect to realtime notifications to reload metrics automatically
  useRealtime({
    onNewSOS: () => loadData(),
    onSOSUpdated: () => loadData(),
    onEscalation: () => loadData(),
  });

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleSendAlert = async () => {
    if (!alertMessage.trim()) return;
    setSmsSending(true);
    setSmsSuccess(null);
    try {
      const res = await sendSupervisorAlert(alertMessage, customPhone);
      if (res.success) {
        setSmsSuccess('Alert successfully dispatched to Twilio fallback queue!');
        setTimeout(() => setSmsSuccess(null), 5000);
      } else {
        setError('Twilio SMS dispatch skipped or failed: ' + (res.reason || 'Unknown error'));
      }
    } catch (err) {
      console.error(err);
      setError('Connection failure while attempting Twilio broadcast.');
    } finally {
      setSmsSending(false);
    }
  };

  const handleAssignTeam = async (incidentId, teamId) => {
    if (!teamId) return;
    setActionProcessing(true);
    try {
      await assignTeam(incidentId, teamId);
      // Reload both local state and modal view
      const updatedIncidents = await getAdminIncidents();
      setIncidents(updatedIncidents);
      const newSelected = updatedIncidents.find(item => item.sos?.incident_id === incidentId);
      setSelectedIncident(newSelected || null);
    } catch (err) {
      console.error(err);
      setError('Failed to assign team to the SOS event.');
    } finally {
      setActionProcessing(false);
    }
  };

  const handleResolveSOS = async (incidentId) => {
    setActionProcessing(true);
    try {
      await resolveSOS(incidentId);
      // Reload both local state and modal view
      const updatedIncidents = await getAdminIncidents();
      setIncidents(updatedIncidents);
      const newSelected = updatedIncidents.find(item => item.sos?.incident_id === incidentId);
      setSelectedIncident(newSelected || null);
    } catch (err) {
      console.error(err);
      setError('Failed to mark the case as resolved.');
    } finally {
      setActionProcessing(false);
    }
  };

  // Filter lists
  const filteredIncidents = incidents.filter((item) => {
    if (statusFilter === 'all') return true;
    return item.sos?.status === statusFilter;
  });

  const smsFallbackLog = incidents.filter((item) => item.sos?.channel === 'sms');

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4f46e5" />
        <Text style={styles.loadingText}>Synchronizing secure dashboard metrics...</Text>
      </View>
    );
  }

  const metrics = systemStatus?.metrics || {};
  const channelStats = systemStatus?.channelStats || {};
  const agents = systemStatus?.agents || {};

  // Formulate Tier connection degradation index
  const isSmsActive = channelStats.sms > 0;
  const isOfflineActive = channelStats.offline > 0;
  
  let currentTier = 'Tier 0 — Online';
  let tierColor = '#10b981';
  let tierDesc = 'Primary high-speed web sockets and API gateways are fully reachable.';

  if (isOfflineActive) {
    currentTier = 'Tier 4 — Local Storage Stack';
    tierColor = '#ef4444';
    tierDesc = 'Total network loss detected. Device offline queueing active.';
  } else if (isSmsActive) {
    currentTier = 'Tier 2 — Twilio SMS Fallback';
    tierColor = '#f59e0b';
    tierDesc = 'Web APIs degraded. SOS packets routed via SMS protocols.';
  }

  const formatDate = (isoString) => {
    if (!isoString) return '—';
    const date = new Date(isoString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' ' + date.toLocaleDateString();
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4f46e5" />
      }
    >
      {error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>⚠️ {error}</Text>
        </View>
      )}

      {/* TOP ROW: Live degradation state & Stats metrics */}
      <View style={styles.sectionRow}>
        {/* Tier status card */}
        <View style={styles.cardLarge}>
          <Text style={styles.cardTitle}>COMMUNICATION DEGRADATION SYSTEM</Text>
          <View style={styles.tierContainer}>
            <View style={[styles.pulseCircle, { backgroundColor: tierColor }]} />
            <Text style={[styles.tierTitle, { color: tierColor }]}>{currentTier}</Text>
          </View>
          <Text style={styles.tierDescription}>{tierDesc}</Text>

          <View style={styles.channelsGrid}>
            <View style={styles.channelStat}>
              <Text style={styles.channelLabel}>⚡ Web (App)</Text>
              <Text style={styles.channelValue}>{channelStats.app || 0}</Text>
            </View>
            <View style={styles.channelStat}>
              <Text style={styles.channelLabel}>💬 Twilio SMS</Text>
              <Text style={styles.channelValue}>{channelStats.sms || 0}</Text>
            </View>
            <View style={styles.channelStat}>
              <Text style={styles.channelLabel}>📦 SQLite Offline</Text>
              <Text style={styles.channelValue}>{channelStats.offline || 0}</Text>
            </View>
          </View>
        </View>

        {/* Basic metrics */}
        <View style={styles.cardSmall}>
          <Text style={styles.cardTitle}>SYSTEM OPERATIONS METRICS</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Total Cases</Text>
              <Text style={styles.statValue}>{metrics.totalCases || 0}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Open SOS</Text>
              <Text style={[styles.statValue, { color: '#ef4444' }]}>{metrics.openCases || 0}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Escalated</Text>
              <Text style={[styles.statValue, { color: '#f59e0b' }]}>{metrics.escalatedCases || 0}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Resolved %</Text>
              <Text style={[styles.statValue, { color: '#10b981' }]}>
                {metrics.totalCases ? Math.round(((metrics.resolvedCases || 0) / metrics.totalCases) * 100) : 0}%
              </Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Active Rescuers</Text>
              <Text style={styles.statValue}>{metrics.activeRescuers || 0}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Available</Text>
              <Text style={[styles.statValue, { color: '#10b981' }]}>{metrics.availableRescuers || 0}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* MIDDLE ROW: Background Agents & Twilio Supervisor Messaging */}
      <View style={styles.sectionRow}>
        {/* Agent health card */}
        <View style={styles.cardHalf}>
          <Text style={styles.cardTitle}>IN-PROCESS BACKGROUND AGENTS (NODE-CRON)</Text>
          <Text style={styles.cardSub}>Monitors status of system cron workers</Text>

          <View style={styles.agentList}>
            {Object.entries(agents).map(([agentName, agent]) => {
              let statusColor = '#94a3b8';
              if (agent.status === 'success') statusColor = '#10b981';
              if (agent.status === 'failed') statusColor = '#ef4444';
              if (agent.status === 'running') statusColor = '#3b82f6';

              return (
                <View key={agentName} style={styles.agentItem}>
                  <View style={styles.agentHeader}>
                    <Text style={styles.agentName}>{agentName.replace('Agent', ' Agent')}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: statusColor + '20', borderColor: statusColor }]}>
                      <Text style={[styles.statusText, { color: statusColor }]}>{agent.status.toUpperCase()}</Text>
                    </View>
                  </View>
                  <Text style={styles.agentMeta}>Last Heartbeat: {formatDate(agent.lastRun)}</Text>
                  {agent.error ? <Text style={styles.agentError}>Error: {agent.error}</Text> : null}
                </View>
              );
            })}
          </View>
        </View>

        {/* Messaging panel */}
        <View style={styles.cardHalf}>
          <Text style={styles.cardTitle}>SUPERVISOR ALERT SYSTEM (TWILIO BROADCAST)</Text>
          <Text style={styles.cardSub}>Dispatch manual warning messages to team supervisors</Text>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Supervisor Mobile Number (Optional)</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Defaults to system configuration phone..."
              placeholderTextColor="#4b5563"
              value={customPhone}
              onChangeText={setCustomPhone}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.inputLabel}>Alert Message Body</Text>
            <TextInput
              style={[styles.textInput, styles.textArea]}
              multiline
              numberOfLines={3}
              value={alertMessage}
              onChangeText={setAlertMessage}
            />
          </View>

          {smsSuccess && (
            <View style={styles.successBox}>
              <Text style={styles.successText}>✅ {smsSuccess}</Text>
            </View>
          )}

          <Pressable
            style={[styles.actionButton, smsSending && styles.buttonDisabled]}
            disabled={smsSending}
            onPress={handleSendAlert}
          >
            {smsSending ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.actionButtonText}>Dispatch Warning Message</Text>
            )}
          </Pressable>
        </View>
      </View>

      {/* HISTORICAL SOS CASES TABLE */}
      <View style={styles.cardFull}>
        <View style={styles.tableHeaderSection}>
          <View>
            <Text style={styles.cardTitle}>SOS EMERGENCY INCIDENTS</Text>
            <Text style={styles.cardSub}>Real-time historical cases log (Max 100 entries shown)</Text>
          </View>

          {/* Filter pills */}
          <View style={styles.filterPills}>
            {['all', 'open', 'assigned', 'resolved', 'escalated'].map((f) => (
              <Pressable
                key={f}
                style={[styles.filterPill, statusFilter === f && styles.filterPillActive]}
                onPress={() => setStatusFilter(f)}
              >
                <Text style={[styles.filterPillText, statusFilter === f && styles.filterPillTextActive]}>
                  {f.toUpperCase()}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* SOS Cases Grid/Table */}
        <View style={styles.table}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.tableHeaderCell, { flex: 1.5 }]}>INCIDENT ID</Text>
            <Text style={[styles.tableHeaderCell, { flex: 1.2 }]}>CHANNEL</Text>
            <Text style={[styles.tableHeaderCell, { flex: 1 }]}>SEVERITY</Text>
            <Text style={[styles.tableHeaderCell, { flex: 1.5 }]}>TYPE</Text>
            <Text style={[styles.tableHeaderCell, { flex: 1.2 }]}>STATUS</Text>
            <Text style={[styles.tableHeaderCell, { flex: 1 }]}>ACTION</Text>
          </View>

          {filteredIncidents.length === 0 ? (
            <Text style={styles.noDataText}>No cases match the selected status filters.</Text>
          ) : (
            filteredIncidents.map((item) => {
              const sos = item.sos || {};
              let statusCol = '#94a3b8';
              if (sos.status === 'resolved') statusCol = '#10b981';
              if (sos.status === 'open') statusCol = '#ef4444';
              if (sos.status === 'assigned') statusCol = '#3b82f6';
              if (sos.status === 'escalated') statusCol = '#f59e0b';

              let chanColor = '#3b82f6';
              if (sos.channel === 'sms') chanColor = '#f59e0b';
              if (sos.channel === 'offline') chanColor = '#ef4444';

              return (
                <View key={sos.incident_id} style={styles.tableRow}>
                  <Text style={[styles.tableCell, { flex: 1.5, fontWeight: '700' }]}>{sos.incident_id}</Text>
                  <View style={{ flex: 1.2 }}>
                    <View style={[styles.chanBadge, { backgroundColor: chanColor + '20', borderColor: chanColor }]}>
                      <Text style={[styles.chanText, { color: chanColor }]}>{sos.channel?.toUpperCase()}</Text>
                    </View>
                  </View>
                  <Text style={[styles.tableCell, { flex: 1 }]}>Level {sos.severity}/5</Text>
                  <Text style={[styles.tableCell, { flex: 1.5, textTransform: 'capitalize' }]}>{sos.disaster_type || '—'}</Text>
                  <View style={{ flex: 1.2 }}>
                    <Text style={{ color: statusCol, fontWeight: '700', textTransform: 'uppercase', fontSize: 13 }}>{sos.status}</Text>
                  </View>
                  <Pressable
                    style={styles.tableButton}
                    onPress={() => setSelectedIncident(item)}
                  >
                    <Text style={styles.tableButtonText}>INSPECT</Text>
                  </Pressable>
                </View>
              );
            })
          )}
        </View>
      </View>

      {/* DEGRADATION LOGS / SMS FALLBACK HISTORY */}
      <View style={styles.cardFull}>
        <Text style={styles.cardTitle}>TWILIO SMS FALLBACK AUDIT LOGS</Text>
        <Text style={styles.cardSub}>Communication logging for SMS fallback verification</Text>

        <View style={styles.table}>
          <View style={styles.tableHeaderRow}>
            <Text style={[styles.tableHeaderCell, { flex: 1.5 }]}>INCIDENT ID</Text>
            <Text style={[styles.tableHeaderCell, { flex: 1.5 }]}>ORIGIN PHONE</Text>
            <Text style={[styles.tableHeaderCell, { flex: 1 }]}>SEVERITY</Text>
            <Text style={[styles.tableHeaderCell, { flex: 3 }]}>INBOUND MESSAGE</Text>
            <Text style={[styles.tableHeaderCell, { flex: 1.5 }]}>DATE LOGGED</Text>
          </View>

          {smsFallbackLog.length === 0 ? (
            <Text style={styles.noDataText}>No SMS fallback routing logs detected.</Text>
          ) : (
            smsFallbackLog.map((item) => {
              const sos = item.sos || {};
              const person = item.person || {};
              return (
                <View key={sos.incident_id} style={styles.tableRow}>
                  <Text style={[styles.tableCell, { flex: 1.5, fontWeight: '700' }]}>{sos.incident_id}</Text>
                  <Text style={[styles.tableCell, { flex: 1.5, color: '#10b981' }]}>{person.phone || 'N/A'}</Text>
                  <Text style={[styles.tableCell, { flex: 1 }]}>S{sos.severity}</Text>
                  <Text style={[styles.tableCell, { flex: 3 }]} numberOfLines={2}>{sos.condition_text || 'Inbound SMS SOS'}</Text>
                  <Text style={[styles.tableCell, { flex: 1.5, fontSize: 12 }]}>{formatDate(sos.created_at)}</Text>
                </View>
              );
            })
          )}
        </View>
      </View>

      {/* INCIDENT INSPECTION MODAL */}
      <Modal
        visible={selectedIncident !== null}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedIncident(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedIncident && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>CASE DETAILS: {selectedIncident.sos?.incident_id}</Text>
                  <Pressable style={styles.closeBtn} onPress={() => setSelectedIncident(null)}>
                    <Text style={styles.closeBtnText}>✕ CLOSE</Text>
                  </Pressable>
                </View>

                <ScrollView style={styles.modalScroll}>
                  <View style={styles.modalGrid}>
                    <View style={styles.modalCol}>
                      <Text style={styles.infoLabel}>STATUS</Text>
                      <Text style={styles.infoValue}>{selectedIncident.sos?.status?.toUpperCase()}</Text>

                      <Text style={styles.infoLabel}>SEVERITY</Text>
                      <Text style={[styles.infoValue, { color: '#ef4444' }]}>Level {selectedIncident.sos?.severity}/5</Text>

                      <Text style={styles.infoLabel}>DISASTER TYPE</Text>
                      <Text style={styles.infoValue}>{selectedIncident.sos?.disaster_type?.toUpperCase() || 'UNKNOWN'}</Text>

                      <Text style={styles.infoLabel}>COORDINATES</Text>
                      <Text style={styles.infoValue}>{selectedIncident.sos?.lat?.toFixed(5)}, {selectedIncident.sos?.lng?.toFixed(5)}</Text>
                    </View>

                    <View style={styles.modalCol}>
                      <Text style={styles.infoLabel}>VICTIM IDENTITY</Text>
                      <Text style={styles.infoValue}>{selectedIncident.person?.name || 'Unknown Citizen'}</Text>

                      <Text style={styles.infoLabel}>PHONE</Text>
                      <Text style={styles.infoValue}>{selectedIncident.person?.phone || 'No phone registered'}</Text>

                      <Text style={styles.infoLabel}>PREFERRED LANGUAGE</Text>
                      <Text style={styles.infoValue}>{selectedIncident.person?.language?.toUpperCase() || 'HI'}</Text>

                      <Text style={styles.infoLabel}>CASE METRICS</Text>
                      <Text style={styles.infoValue}>Accuracy: {selectedIncident.sos?.accuracy_m?.toFixed(0)}m | Channel: {selectedIncident.sos?.channel}</Text>
                    </View>
                  </View>

                  <View style={styles.modalFullCol}>
                    <Text style={styles.infoLabel}>EMERGENCY DESCRIPTION</Text>
                    <Text style={styles.modalDescription}>
                      "{selectedIncident.sos?.condition_text || 'No description provided.'}"
                    </Text>
                  </View>

                  {/* Photo Evidence */}
                  {selectedIncident.sos?.photo_url && (
                    <View style={styles.modalFullCol}>
                      <Text style={styles.infoLabel}>PHOTO EVIDENCE (CLOUDINARY)</Text>
                      <Image source={{ uri: selectedIncident.sos.photo_url }} style={styles.evidenceImage} resizeMode="contain" />
                    </View>
                  )}

                  {/* Rescue assignment section */}
                  <View style={styles.modalFullCol}>
                    <Text style={styles.infoLabel}>ASSIGNED RESCUE TEAM</Text>
                    {selectedIncident.team ? (
                      <View style={styles.assignedBox}>
                        <Text style={styles.assignedName}>🚨 {selectedIncident.team.name}</Text>
                        <Text style={styles.assignedStatus}>Status: busy | Coordinates: {selectedIncident.team.lat}, {selectedIncident.team.lng}</Text>
                      </View>
                    ) : (
                      <Text style={styles.assignedNone}>No rescue team currently assigned to this SOS event.</Text>
                    )}

                    {selectedIncident.sos?.status !== 'resolved' && (
                      <View style={styles.assignmentForm}>
                        <Text style={styles.pickerLabel}>Re-route dispatch to available rescuer:</Text>
                        
                        <View style={styles.rescuersDropdown}>
                          {teams.filter(t => t.team.status === 'available').length === 0 ? (
                            <Text style={styles.noRescuersText}>No available rescue units online.</Text>
                          ) : (
                            teams.filter(t => t.team.status === 'available').map((t) => (
                              <Pressable
                                key={t.team.id}
                                style={[styles.rescuerPill, assigningTeamId === t.team.id && styles.rescuerPillActive]}
                                onPress={() => setAssigningTeamId(t.team.id)}
                              >
                                <Text style={[styles.rescuerPillText, assigningTeamId === t.team.id && styles.rescuerPillTextActive]}>
                                  {t.team.name} (Available)
                                </Text>
                              </Pressable>
                            ))
                          )}
                        </View>

                        {assigningTeamId ? (
                          <Pressable
                            style={[styles.dispatchBtn, actionProcessing && styles.buttonDisabled]}
                            disabled={actionProcessing}
                            onPress={() => handleAssignTeam(selectedIncident.sos.incident_id, assigningTeamId)}
                          >
                            <Text style={styles.dispatchBtnText}>DISPATCH RESCUER</Text>
                          </Pressable>
                        ) : null}
                      </View>
                    )}
                  </View>
                </ScrollView>

                <View style={styles.modalFooter}>
                  {selectedIncident.sos?.status !== 'resolved' && (
                    <Pressable
                      style={[styles.resolveBtn, actionProcessing && styles.buttonDisabled]}
                      disabled={actionProcessing}
                      onPress={() => handleResolveSOS(selectedIncident.sos.incident_id)}
                    >
                      <Text style={styles.resolveBtnText}>MARK RESOLVED</Text>
                    </Pressable>
                  )}
                  <Pressable style={styles.cancelBtn} onPress={() => setSelectedIncident(null)}>
                    <Text style={styles.cancelBtnText}>DISMISS</Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  content: {
    padding: 24,
    gap: 20,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    padding: 24,
  },
  loadingText: {
    color: '#94a3b8',
    marginTop: 16,
    fontSize: 15,
  },
  errorBanner: {
    backgroundColor: '#ef444420',
    borderColor: '#ef4444',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  errorText: {
    color: '#f87171',
    fontWeight: '600',
  },
  sectionRow: {
    flexDirection: Platform.OS === 'web' ? 'row' : 'column',
    gap: 20,
    width: '100%',
  },
  cardLarge: {
    flex: Platform.OS === 'web' ? 1.5 : 1,
    backgroundColor: '#1e293b',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 16,
    padding: 24,
  },
  cardSmall: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 16,
    padding: 24,
  },
  cardHalf: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 16,
    padding: 24,
  },
  cardFull: {
    width: '100%',
    backgroundColor: '#1e293b',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 16,
    padding: 24,
  },
  cardTitle: {
    color: '#f8fafc',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  cardSub: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 4,
    marginBottom: 16,
  },
  tierContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
    gap: 12,
  },
  pulseCircle: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  tierTitle: {
    fontSize: 22,
    fontWeight: '900',
  },
  tierDescription: {
    color: '#94a3b8',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 20,
  },
  channelsGrid: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  channelStat: {
    flex: 1,
    minWidth: 110,
    backgroundColor: '#0f172a',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  channelLabel: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '700',
  },
  channelValue: {
    color: '#f8fafc',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 16,
  },
  statBox: {
    width: '47%',
    backgroundColor: '#0f172a',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  statLabel: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '700',
  },
  statValue: {
    color: '#f8fafc',
    fontSize: 22,
    fontWeight: '900',
    marginTop: 4,
  },
  agentList: {
    gap: 12,
  },
  agentItem: {
    backgroundColor: '#0f172a',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  agentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  agentName: {
    color: '#f8fafc',
    fontWeight: '700',
    fontSize: 14,
  },
  statusBadge: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  agentMeta: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 8,
  },
  agentError: {
    color: '#ef4444',
    fontSize: 11,
    marginTop: 4,
    fontStyle: 'italic',
  },
  formGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: '#0f172a',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    color: '#f8fafc',
    fontSize: 14,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  actionButton: {
    backgroundColor: '#4f46e5',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  successBox: {
    backgroundColor: '#10b98115',
    borderColor: '#10b981',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  successText: {
    color: '#34d399',
    fontSize: 13,
    fontWeight: '600',
  },
  tableHeaderSection: {
    flexDirection: Platform.OS === 'web' ? 'row' : 'column',
    justifyContent: 'space-between',
    alignItems: Platform.OS === 'web' ? 'center' : 'flex-start',
    marginBottom: 20,
    gap: 12,
  },
  filterPills: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#0f172a',
    borderWidth: 1,
    borderColor: '#334155',
  },
  filterPillActive: {
    backgroundColor: '#4f46e5',
    borderColor: '#4f46e5',
  },
  filterPillText: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '800',
  },
  filterPillTextActive: {
    color: '#fff',
  },
  table: {
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#0f172a',
    padding: 14,
    borderBottomWidth: 1,
    borderColor: '#334155',
  },
  tableHeaderCell: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '800',
  },
  tableRow: {
    flexDirection: 'row',
    padding: 14,
    borderBottomWidth: 1,
    borderColor: '#334155',
    backgroundColor: '#1e293b',
    alignItems: 'center',
  },
  tableCell: {
    color: '#f8fafc',
    fontSize: 13,
  },
  noDataText: {
    color: '#64748b',
    padding: 24,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  chanBadge: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  chanText: {
    fontSize: 10,
    fontWeight: '800',
  },
  tableButton: {
    backgroundColor: '#334155',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  tableButtonText: {
    color: '#f8fafc',
    fontSize: 11,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: '#1e293b',
    borderColor: '#334155',
    borderWidth: 1,
    borderRadius: 16,
    width: '100%',
    maxWidth: 700,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderColor: '#334155',
    backgroundColor: '#0f172a',
  },
  modalTitle: {
    color: '#f8fafc',
    fontWeight: '800',
    fontSize: 16,
  },
  closeBtn: {
    backgroundColor: '#ef444420',
    borderColor: '#ef4444',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  closeBtnText: {
    color: '#ef4444',
    fontSize: 11,
    fontWeight: '800',
  },
  modalScroll: {
    padding: 20,
  },
  modalGrid: {
    flexDirection: Platform.OS === 'web' ? 'row' : 'column',
    gap: 20,
    marginBottom: 20,
  },
  modalCol: {
    flex: 1,
    gap: 12,
  },
  modalFullCol: {
    width: '100%',
    marginBottom: 20,
  },
  infoLabel: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  infoValue: {
    color: '#f8fafc',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
    marginBottom: 6,
  },
  modalDescription: {
    color: '#cbd5e1',
    fontSize: 14,
    backgroundColor: '#0f172a',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    marginTop: 4,
    fontStyle: 'italic',
  },
  evidenceImage: {
    width: '100%',
    height: 250,
    borderRadius: 12,
    marginTop: 6,
    backgroundColor: '#0f172a',
  },
  assignedBox: {
    backgroundColor: '#10b98110',
    borderColor: '#10b981',
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginTop: 6,
  },
  assignedName: {
    color: '#10b981',
    fontWeight: '800',
    fontSize: 14,
  },
  assignedStatus: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 4,
  },
  assignedNone: {
    color: '#f59e0b',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
  },
  assignmentForm: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderColor: '#334155',
  },
  pickerLabel: {
    color: '#f8fafc',
    fontWeight: '700',
    fontSize: 13,
    marginBottom: 10,
  },
  rescuersDropdown: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  rescuerPill: {
    backgroundColor: '#0f172a',
    borderColor: '#334155',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  rescuerPillActive: {
    borderColor: '#4f46e5',
    backgroundColor: '#4f46e530',
  },
  rescuerPillText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '700',
  },
  rescuerPillTextActive: {
    color: '#fff',
  },
  noRescuersText: {
    color: '#64748b',
    fontStyle: 'italic',
    fontSize: 13,
  },
  dispatchBtn: {
    backgroundColor: '#4f46e5',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  dispatchBtnText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 13,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 20,
    borderTopWidth: 1,
    borderColor: '#334155',
    backgroundColor: '#0f172a',
    gap: 10,
  },
  resolveBtn: {
    backgroundColor: '#10b981',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  resolveBtnText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 13,
  },
  cancelBtn: {
    backgroundColor: '#334155',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  cancelBtnText: {
    color: '#cbd5e1',
    fontWeight: '800',
    fontSize: 13,
  },
});
