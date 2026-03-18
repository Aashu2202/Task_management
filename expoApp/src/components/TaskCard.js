import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, Platform } from 'react-native';
import { colors, shadows } from '../theme/colors';
import { Clock, Play, Square, User, Briefcase } from 'lucide-react-native';
import api from '../services/api';

const TaskCard = ({ task, onPress, onRefresh }) => {
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let interval;
    if (task.Is_Running) {
      interval = setInterval(() => {
        // live counting placeholder
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [task.Is_Running]);

  const formatSeconds = (totalSeconds) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return [hours, minutes, seconds].map(v => v < 10 ? '0' + v : v).join(':');
  };

  const handleStartTimer = async () => {
    setLoading(true);
    try {
      await api.post(`/tasks/${task.Task_Id}/start`);
      if (onRefresh) onRefresh();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to start timer');
    } finally {
      setLoading(false);
    }
  };

  const handleStopTimer = async () => {
    setLoading(true);
    try {
      await api.post(`/tasks/${task.Task_Id}/stop`);
      if (onRefresh) onRefresh();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to stop timer');
    } finally {
      setLoading(false);
    }
  };

  const statusColors = {
    'Pending': colors.pending,
    'In Progress': colors.inProgress,
    'Completed': colors.success,
    'Hold': colors.danger
  };

  const typeConfig = {
    'Bug': { bg: 'rgba(239, 68, 68, 0.1)', color: colors.danger },
    'Add-on': { bg: 'rgba(16, 185, 129, 0.1)', color: colors.success },
    'New Req.': { bg: 'rgba(59, 130, 246, 0.1)', color: colors.info },
    'Error': { bg: 'rgba(245, 158, 11, 0.1)', color: colors.warning }
  };

  const currentType = typeConfig[task.Task_Type] || typeConfig['New Req.'];

  return (
    <View style={styles.card}>
      <TouchableOpacity onPress={onPress}>
        <View style={styles.topRow}>
          <View style={[styles.typeBadge, { backgroundColor: currentType.bg, borderColor: currentType.color }]}>
            <Text style={[styles.typeText, { color: currentType.color }]}>{task.Task_Type || 'Req'}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: (statusColors[task.Status] || colors.textMuted) + '20' }]}>
            <View style={[styles.statusDot, { backgroundColor: statusColors[task.Status] || colors.textMuted }]} />
            <Text style={[styles.statusText, { color: statusColors[task.Status] || colors.textMuted }]}>{task.Status}</Text>
          </View>
        </View>

        <Text style={styles.systemName}>{task.System_Name || 'General System'}</Text>
        <Text style={styles.title} numberOfLines={1}>{task.Title}</Text>
        <Text style={styles.description} numberOfLines={2}>{task.Description || 'No description provided.'}</Text>

        <View style={styles.metaSection}>
          <View style={styles.metaItem}>
            <Briefcase size={14} color={colors.textMuted} />
            <Text style={styles.metaText}>{task.Client_Name || 'No Client'}</Text>
          </View>
          <View style={styles.metaItem}>
            <User size={14} color={colors.textMuted} />
            <Text style={styles.metaText}>{task.Assigned_Person_Name || 'Me'}</Text>
          </View>
        </View>
      </TouchableOpacity>

      <View style={styles.divider} />

      <View style={styles.footer}>
        <View style={styles.timerSection}>
          <Clock size={18} color={task.Is_Running ? colors.accent : colors.textMuted} />
          <Text style={[styles.timeValue, task.Is_Running && styles.timeValueActive]}>
            {formatSeconds(task.Total_Time || 0)}
          </Text>
        </View>

        <View style={styles.timerActions}>
          {loading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : task.Is_Running ? (
            <TouchableOpacity style={[styles.timerBtn, styles.stopBtn]} onPress={handleStopTimer}>
              <Square size={16} color={colors.white} fill={colors.white} />
              <Text style={styles.btnText}>STOP</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={[styles.timerBtn, styles.startBtn]} onPress={handleStartTimer}>
              <Play size={16} color={colors.white} fill={colors.white} />
              <Text style={styles.btnText}>START</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { 
    backgroundColor: colors.surface, 
    borderRadius: 24, 
    padding: 20, 
    marginBottom: 20, 
    borderWidth: 1, 
    borderColor: colors.glassBorder, 
    ...shadows.card 
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  typeBadge: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1 },
  typeText: { fontSize: 11, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 12, gap: 8 },
  statusDot: { width: 8, height: 8, borderRadius: 4, ...shadows.glow },
  statusText: { fontSize: 13, fontWeight: '700', letterSpacing: 0.5 },
  systemName: { fontSize: 13, color: colors.primaryLight, fontWeight: '700', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1.5 },
  title: { fontSize: 22, fontWeight: '800', color: colors.textPrimary, marginBottom: 8 },
  description: { fontSize: 15, color: colors.textSecondary, marginBottom: 20, lineHeight: 22 },
  metaSection: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginBottom: 6 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surfaceLight, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  metaText: { fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
  divider: { height: 1, backgroundColor: colors.glassBorder, marginVertical: 20 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timerSection: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(0,0,0,0.2)', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16 },
  timeValue: { fontSize: 18, fontWeight: '800', color: colors.textPrimary, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', letterSpacing: 1 },
  timeValueActive: { color: colors.accent, ...shadows.glow },
  timerActions: { flexDirection: 'row', gap: 10 },
  timerBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 20, borderRadius: 16, ...shadows.glow },
  startBtn: { backgroundColor: colors.primary },
  stopBtn: { backgroundColor: colors.danger, shadowColor: colors.danger },
  btnText: { color: colors.white, fontWeight: '800', fontSize: 14, letterSpacing: 1 }
});

export default TaskCard;
