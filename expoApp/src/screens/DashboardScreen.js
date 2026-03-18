import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, ActivityIndicator, 
  RefreshControl, Animated, Dimensions, TouchableOpacity, Image, Platform, Modal 
} from 'react-native';
import { 
  isToday, isYesterday, isTomorrow, isSameMonth, isSameYear, subMonths, 
  format, startOfWeek, addDays, getDay
} from 'date-fns';
import { colors, shadows } from '../theme/colors';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Calendar, Briefcase, Clock, Bell, Network, CheckCircle, PauseCircle } from 'lucide-react-native';
import TaskCard from '../components/TaskCard';
import TaskForm from '../components/TaskForm';

const { width } = Dimensions.get('window');

const StatCard = ({ title, count, subtitle, icon, color, active, onPress, delay = 0 }) => {
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, friction: 6, delay, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 400, delay, useNativeDriver: true }),
    ]).start();
  }, [delay, scaleAnim, fadeAnim]);

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={{ width: '47%', marginBottom: 16 }}>
      <Animated.View style={[
        styles.statCard, 
        active && { borderColor: color, backgroundColor: color + '15', ...shadows.glow },
        { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }
      ]}>
        <View style={styles.statTop}>
          <View style={[styles.statIconBox, { backgroundColor: color + '25', borderWidth: 1, borderColor: active ? color : color + '50' }]}>
            {icon}
          </View>
          <Text style={styles.statTitle}>{title}</Text>
        </View>
        <View style={styles.statBottom}>
          <Text style={styles.statCount}>{count}</Text>
          <Text style={[styles.statSubtitle, active && { color: color }]}>{subtitle}</Text>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
};

const DashboardScreen = ({ navigation }) => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  
  // Filters
  const filters = ['Today', 'Yesterday', 'Tomorrow', 'This Month', 'Last Month', 'This Year', 'Custom'];
  const [dateFilter, setDateFilter] = useState('Today');
  const [customStart, setCustomStart] = useState(null);
  const [customEnd, setCustomEnd] = useState(null);
  const [activeCard, setActiveCard] = useState('Total');

  // Modals
  const [isTasksModalVisible, setIsTasksModalVisible] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [profileImgError, setProfileImgError] = useState(false);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const response = await api.get('/tasks');
      setTasks(response.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateTask = async (taskId, data) => {
    try {
      await api.put(`/tasks/${taskId}`, data);
      setIsModalVisible(false);
      setSelectedTask(null);
      fetchTasks();
    } catch (error) {
      console.error(error);
    }
  };

  // ─── FILTER LOGIC ─────────────────────────────────
  const dateFilteredTasks = useMemo(() => {
    return tasks.filter(t => {
      const d = new Date(t.Assigned_Date || t.Created_at);
      if (dateFilter === 'Today') return isToday(d);
      if (dateFilter === 'Yesterday') return isYesterday(d);
      if (dateFilter === 'Tomorrow') return isTomorrow(d);
      if (dateFilter === 'This Month') return isSameMonth(d, new Date());
      if (dateFilter === 'Last Month') return isSameMonth(d, subMonths(new Date(), 1));
      if (dateFilter === 'This Year') return isSameYear(d, new Date());
      if (dateFilter === 'Custom' && customStart && customEnd) {
        return d >= customStart && d <= customEnd;
      }
      if (dateFilter === 'Custom' && (!customStart || !customEnd)) {
        return false; // If custom selected but no dates
      }
      return true;
    });
  }, [tasks, dateFilter, customStart, customEnd]);

  const stats = useMemo(() => ({
    Total: dateFilteredTasks.length,
    Pending: dateFilteredTasks.filter(t => t.Status === 'Pending').length,
    Hold: dateFilteredTasks.filter(t => t.Status === 'Hold').length,
    Completed: dateFilteredTasks.filter(t => t.Status === 'Completed').length,
  }), [dateFilteredTasks]);

  const finalTasks = useMemo(() => {
    return dateFilteredTasks.filter(t => {
      if (activeCard === 'Total') return true;
      return t.Status === activeCard;
    });
  }, [dateFilteredTasks, activeCard]);

  const totalTimeSeconds = dateFilteredTasks.reduce((acc, t) => acc + (t.Total_Time || 0), 0);
  const totalHours = Math.floor(totalTimeSeconds / 3600);
  const totalMinutes = Math.floor((totalTimeSeconds % 3600) / 60);

  // Chart data computation (Count tasks per day of the week for the filtered list)
  const chartData = useMemo(() => {
    const days = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    const counts = [0, 0, 0, 0, 0, 0, 0];
    dateFilteredTasks.forEach(t => {
      const d = new Date(t.Assigned_Date || t.Created_at);
      counts[d.getDay()] += 1;
    });
    const max = Math.max(...counts, 1);
    return days.map((day, ix) => ({ day, count: counts[ix], height: (counts[ix] / max) * 100 }));
  }, [dateFilteredTasks]);


  if (loading && !tasks.length) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.glowBase} />

      <ScrollView 
        contentContainerStyle={{ paddingBottom: 120 }} 
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchTasks} tintColor={colors.primary} />}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View style={styles.userInfo}>
            <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
              {user?.Profile_Photo_URL && !profileImgError ? (
                <Image 
                  source={{ uri: user.Profile_Photo_URL }} 
                  style={styles.profilePic} 
                  onError={() => setProfileImgError(true)}
                />
              ) : (
                <View style={styles.profilePlaceholder}>
                  <Text style={styles.initials}>{user?.First_Name?.[0] || 'U'}</Text>
                </View>
              )}
            </TouchableOpacity>
            <View>
              <Text style={styles.userGreeting}>Dashboard</Text>
              <Text style={styles.userName}>{user?.First_Name} {user?.Last_Name}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.bellBtn}>
            <Bell color={colors.primaryLight} size={22} />
          </TouchableOpacity>
        </View>

        {/* TOP FILTERS */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={{ paddingHorizontal: 20 }}>
          {filters.map(f => (
            <TouchableOpacity 
              key={f} 
              onPress={() => setDateFilter(f)}
              style={[styles.filterPill, dateFilter === f && styles.filterPillActive]}
            >
              <Text style={[styles.filterText, dateFilter === f && styles.filterTextActive]}>{f}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* CUSTOM RANGE PICKERS (If Custom selected) */}
        {dateFilter === 'Custom' && (
          <View style={styles.customRangeContainer}>
            <View style={styles.customDateBox}>
              <Text style={styles.customDateLabel}>Start Date</Text>
              <TouchableOpacity style={styles.customDateBtn}>
                <Text style={styles.customDateValue}>{customStart ? format(customStart, 'MMM d, yyyy') : 'Select Start'}</Text>
                {Platform.OS === 'web' && React.createElement('input', {
                  type: 'date',
                  onChange: (e) => e.target.value && setCustomStart(new Date(e.target.value)),
                  style: { position: 'absolute', opacity: 0, width: '100%', height: '100%', cursor: 'pointer' }
                })}
              </TouchableOpacity>
            </View>
            <View style={styles.customDateBox}>
              <Text style={styles.customDateLabel}>End Date</Text>
              <TouchableOpacity style={styles.customDateBtn}>
                <Text style={styles.customDateValue}>{customEnd ? format(customEnd, 'MMM d, yyyy') : 'Select End'}</Text>
                {Platform.OS === 'web' && React.createElement('input', {
                  type: 'date',
                  onChange: (e) => e.target.value && setCustomEnd(new Date(e.target.value)),
                  style: { position: 'absolute', opacity: 0, width: '100%', height: '100%', cursor: 'pointer' }
                })}
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* 2x2 STAT CARDS */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Task Status ({dateFilter})</Text>
          <View style={styles.statsGrid}>
            <StatCard title="Total Tasks" count={stats.Total} subtitle="All" icon={<Briefcase color="#4B7BFF" size={20} />} color="#4B7BFF" active={false} onPress={() => { setActiveCard('Total'); setIsTasksModalVisible(true); }} delay={0} />
            <StatCard title="Pending" count={stats.Pending} subtitle="Awaiting" icon={<Network color="#8E44AD" size={20} />} color="#8E44AD" active={false} onPress={() => { setActiveCard('Pending'); setIsTasksModalVisible(true); }} delay={100} />
            <StatCard title="Hold" count={stats.Hold} subtitle="Paused" icon={<PauseCircle color="#E67E22" size={20} />} color="#E67E22" active={false} onPress={() => { setActiveCard('Hold'); setIsTasksModalVisible(true); }} delay={200} />
            <StatCard title="Completed" count={stats.Completed} subtitle="Done" icon={<CheckCircle color="#2ECC71" size={20} />} color="#2ECC71" active={false} onPress={() => { setActiveCard('Completed'); setIsTasksModalVisible(true); }} delay={300} />
          </View>
        </View>

        {/* TOTAL TIME CONSUMPTION */}
        <View style={styles.section}>
          <View style={styles.timeCard}>
            <View style={styles.timeIconBox}>
              <Clock color={colors.white} size={28} />
            </View>
            <View>
              <Text style={styles.timeLabel}>Total Time Consumption</Text>
              <Text style={styles.timeValue}>{totalHours}h {totalMinutes}m</Text>
            </View>
          </View>
        </View>

        {/* WEEKLY CHART (BAR GRAPH) */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Volume Graph</Text>
          <View style={styles.chartCard}>
            <View style={styles.chartBars}>
              {chartData.map((data, ix) => (
                <View key={ix} style={styles.barColumn}>
                  <Text style={styles.barCount}>{data.count > 0 ? data.count : ''}</Text>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { height: `${data.height}%` }]} />
                  </View>
                  <Text style={styles.barDay}>{data.day}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* FILTERED TASKS LIST (RECENT TASKS) */}
        <View style={[styles.section, { minHeight: 300 }]}>
          <Text style={styles.sectionTitle}>Recent Tasks (Filtered)</Text>
          
          {dateFilteredTasks.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No tasks found for this date filter.</Text>
            </View>
          ) : (
            dateFilteredTasks.slice(0, 15).map(task => (
              <TaskCard 
                key={task.Task_Id} 
                task={task} 
                onPress={() => { setSelectedTask(task); setIsModalVisible(true); }} 
                onRefresh={fetchTasks}
              />
            ))
          )}
        </View>
      </ScrollView>

      {/* MODAL FOR STAT CARD TASKS */}
      <Modal visible={isTasksModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.handle} />
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{activeCard === 'Total' ? 'ALL TASKS' : `${activeCard.toUpperCase()} TASKS`}</Text>
                <Text style={styles.modalSubtitle}>{finalTasks.length} tasks matched</Text>
              </View>
              <TouchableOpacity onPress={() => setIsTasksModalVisible(false)} style={styles.modalCloseBtn}>
                <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: '800' }}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
              {finalTasks.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyText}>No tasks found.</Text>
                </View>
              ) : (
                finalTasks.map(task => (
                  <TaskCard 
                    key={task.Task_Id} 
                    task={task} 
                    onPress={() => { setIsTasksModalVisible(false); setSelectedTask(task); setIsModalVisible(true); }} 
                    onRefresh={fetchTasks}
                  />
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {isModalVisible && (
        <TaskForm 
          visible={isModalVisible} 
          onClose={() => { setIsModalVisible(false); setSelectedTask(null); }}
          onSubmit={(data) => handleUpdateTask(selectedTask.Task_Id, data)}
          initialData={selectedTask}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingTop: 10 },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  glowBase: { position: 'absolute', top: -50, right: -100, width: 300, height: 300, borderRadius: 150, backgroundColor: colors.primary, opacity: 0.15, filter: 'blur(60px)' },
  
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, marginBottom: 20 },
  userInfo: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  profilePic: { width: 50, height: 50, borderRadius: 25, borderWidth: 2, borderColor: colors.primary },
  profilePlaceholder: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.surface, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: colors.glassBorder, ...shadows.glow },
  initials: { color: colors.white, fontWeight: '800', fontSize: 18 },
  userGreeting: { fontSize: 13, color: colors.primaryLight, letterSpacing: 1, fontWeight: '700', textTransform: 'uppercase' },
  userName: { fontSize: 22, fontWeight: '800', color: colors.textPrimary, letterSpacing: 0.5 },
  bellBtn: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.surface, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.glassBorder, ...shadows.soft },
  
  filterScroll: { marginBottom: 24, maxHeight: 45 },
  filterPill: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, backgroundColor: colors.surface, marginRight: 12, borderWidth: 1, borderColor: colors.glassBorder },
  filterPillActive: { backgroundColor: colors.primary, borderColor: colors.primaryLight, ...shadows.glow },
  filterText: { fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
  filterTextActive: { color: colors.white, fontWeight: '800' },

  customRangeContainer: { flexDirection: 'row', paddingHorizontal: 20, gap: 12, marginBottom: 24 },
  customDateBox: { flex: 1 },
  customDateLabel: { fontSize: 11, color: colors.textMuted, marginBottom: 6, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  customDateBtn: { height: 48, backgroundColor: colors.surface, borderRadius: 16, justifyContent: 'center', paddingHorizontal: 16, borderWidth: 1, borderColor: colors.glassBorder },
  customDateValue: { color: colors.primaryLight, fontWeight: '700', fontSize: 14 },

  section: { paddingHorizontal: 20, marginBottom: 24 },
  sectionTitle: { fontSize: 13, fontWeight: '800', color: colors.textMuted, letterSpacing: 1.5, marginBottom: 16, textTransform: 'uppercase' },
  
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  statCard: { backgroundColor: colors.surface, borderRadius: 24, padding: 20, height: 140, justifyContent: 'space-between', borderWidth: 1, borderColor: colors.glassBorder, ...shadows.soft },
  statTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  statIconBox: { width: 42, height: 42, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  statTitle: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
  statBottom: { gap: 2 },
  statCount: { fontSize: 32, fontWeight: '800', color: colors.textPrimary, letterSpacing: -1 },
  statSubtitle: { fontSize: 12, color: colors.textMuted, fontWeight: '700', textTransform: 'uppercase' },

  timeCard: { backgroundColor: colors.primary, borderRadius: 24, padding: 24, flexDirection: 'row', alignItems: 'center', gap: 20, ...shadows.glow },
  timeIconBox: { width: 60, height: 60, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  timeLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 },
  timeValue: { color: colors.white, fontSize: 32, fontWeight: '800' },

  chartCard: { backgroundColor: colors.surface, borderRadius: 24, padding: 24, paddingTop: 32, borderWidth: 1, borderColor: colors.glassBorder, ...shadows.soft },
  chartBars: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 160 },
  barColumn: { alignItems: 'center', width: 34 },
  barCount: { fontSize: 11, color: colors.primaryLight, fontWeight: '800', marginBottom: 6 },
  barTrack: { width: 14, height: 100, backgroundColor: colors.surfaceLight, borderRadius: 7, justifyContent: 'flex-end', overflow: 'hidden' },
  barFill: { width: '100%', backgroundColor: colors.primary, borderRadius: 7 },
  barDay: { fontSize: 12, color: colors.textMuted, fontWeight: '700', marginTop: 12, textTransform: 'uppercase' },

  emptyState: { padding: 40, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 24, borderWidth: 1, borderColor: colors.glassBorder },
  emptyText: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },

  modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  modalContent: { backgroundColor: colors.surface, height: '85%', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, borderWidth: 1, borderColor: colors.glassBorder, ...shadows.glow },
  handle: { width: 48, height: 6, borderRadius: 3, backgroundColor: colors.glassBorder, alignSelf: 'center', marginBottom: 24 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 },
  modalTitle: { fontSize: 24, fontWeight: '800', color: colors.textPrimary, letterSpacing: 1 },
  modalSubtitle: { fontSize: 13, color: colors.primaryLight, marginTop: 4, letterSpacing: 0.5, textTransform: 'uppercase' },
  modalCloseBtn: { padding: 8, backgroundColor: colors.surfaceLight, borderRadius: 14, borderWidth: 1, borderColor: colors.glassBorder }
});

export default DashboardScreen;
