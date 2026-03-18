import React, { useState, useEffect, useMemo } from 'react';
import { 
  View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, 
  ScrollView 
} from 'react-native';
import { format, addDays, isSameDay, startOfMonth, endOfMonth, eachDayOfInterval, subMonths, addMonths } from 'date-fns';
import { Calendar, Filter, User, Briefcase, Activity } from 'lucide-react-native';
import { colors, shadows } from '../theme/colors';
import api from '../services/api';
import TaskCard from '../components/TaskCard';
import TaskForm from '../components/TaskForm'; // For viewing/editing
import { useAuth } from '../context/AuthContext';

const CalendarScreen = () => {
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters State
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedDoer, setSelectedDoer] = useState('All');
  const [selectedCompany, setSelectedCompany] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  const [selectedTask, setSelectedTask] = useState(null);
  const [isModalVisible, setIsModalVisible] = useState(false);

  const [currentMonth, setCurrentMonth] = useState(new Date());

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(monthStart);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  
  let startOffset = monthStart.getDay() - 1; 
  if (startOffset < 0) startOffset = 6;
  const blankDays = Array(startOffset).fill(null);

  const getTaskDotsForDay = (date) => {
    const dayTasks = tasks.filter(t => {
      const taskDate = t.Deadline ? new Date(t.Deadline) : new Date(t.Assigned_Date);
      return isSameDay(taskDate, date);
    });
    if (dayTasks.length === 0) return null;
    return (
      <View style={styles.taskIndicatorsRow}>
        {dayTasks.slice(0, 3).map((t, idx) => {
          let dotColor = colors.pending;
          if (t.Status === 'Completed') dotColor = colors.success;
          if (t.Status === 'In Progress') dotColor = colors.primaryLight;
          if (t.Status === 'Hold') dotColor = colors.danger;
          return <View key={idx} style={[styles.taskDot, { backgroundColor: dotColor }]} />;
        })}
      </View>
    );
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [tasksRes, usersRes] = await Promise.all([
        api.get('/tasks'),
        api.get('/users')
      ]);
      setTasks(tasksRes.data);
      setUsers(usersRes.data);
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
      fetchData();
    } catch (error) {
      console.error(error);
    }
  };

  const companies = useMemo(() => {
    const list = tasks.map(t => t.Client_Name).filter(c => c && c.trim() !== '');
    return ['All', ...new Set(list)];
  }, [tasks]);

  const statuses = ['All', 'Pending', 'In Progress', 'Hold', 'Completed'];

  const filteredTasks = tasks.filter(task => {
    const taskDate = task.Deadline ? new Date(task.Deadline) : new Date(task.Assigned_Date);
    if (!isSameDay(taskDate, selectedDate)) return false;

    if (selectedDoer !== 'All') {
      const isDoer = task.Assigned_Person_Name === selectedDoer || 
                     (task.members && task.members.some(m => m.user?.First_Name === selectedDoer));
      if (!isDoer) return false;
    }

    if (selectedCompany !== 'All' && task.Client_Name !== selectedCompany) return false;
    if (selectedStatus !== 'All' && task.Status !== selectedStatus) return false;

    return true;
  });

  const ListHeader = () => (
    <View>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>{format(currentMonth, 'MMMM')}</Text>
        <View style={styles.monthPills}>
          <TouchableOpacity onPress={() => setCurrentMonth(subMonths(currentMonth, 1))} style={styles.monthNavBtn}>
            <Text style={styles.monthNavText}>&lt;</Text>
          </TouchableOpacity>
          <Text style={styles.monthYearText}>{format(currentMonth, 'yyyy')}</Text>
          <TouchableOpacity onPress={() => setCurrentMonth(addMonths(currentMonth, 1))} style={styles.monthNavBtn}>
            <Text style={styles.monthNavText}>&gt;</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* FULL GRID CALENDAR */}
      <View style={styles.calendarContainer}>
        <View style={styles.weekDays}>
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => (
            <Text key={d} style={styles.weekDayText}>{d}</Text>
          ))}
        </View>

        <View style={styles.daysGrid}>
          {blankDays.map((_, i) => (
            <View key={`blank-${i}`} style={styles.dayCellContainer}>
              <View style={styles.dayBlank} />
            </View>
          ))}
          
          {daysInMonth.map((date, i) => {
            const isSelected = isSameDay(date, selectedDate);
            return (
              <View key={i} style={styles.dayCellContainer}>
                <TouchableOpacity
                  style={[styles.dayCell, isSelected && styles.dayCellSelected]}
                  onPress={() => setSelectedDate(date)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.dayText, isSelected && { color: colors.white }]}>
                    {format(date, 'd')}
                  </Text>
                  {getTaskDotsForDay(date)}
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      </View>

      {/* FILTERS SECTION */}
      <View style={styles.filtersSection}>
        <View style={styles.filterRow}>
          <User size={16} color={colors.textMuted} style={{ marginRight: 8 }} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity onPress={() => setSelectedDoer('All')} style={[styles.filterChip, selectedDoer === 'All' && styles.filterChipActive]}>
              <Text style={[styles.filterText, selectedDoer === 'All' && styles.filterTextActive]}>Any Doer</Text>
            </TouchableOpacity>
            {users.map(u => (
              <TouchableOpacity 
                key={u.User_Id} 
                onPress={() => setSelectedDoer(u.First_Name)} 
                style={[styles.filterChip, selectedDoer === u.First_Name && styles.filterChipActive]}
              >
                <Text style={[styles.filterText, selectedDoer === u.First_Name && styles.filterTextActive]}>{u.First_Name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.filterRow}>
          <Briefcase size={16} color={colors.textMuted} style={{ marginRight: 8 }} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {companies.map(c => (
              <TouchableOpacity key={c} onPress={() => setSelectedCompany(c)} style={[styles.filterChip, selectedCompany === c && styles.filterChipActive]}>
                <Text style={[styles.filterText, selectedCompany === c && styles.filterTextActive]}>
                  {c === 'All' ? 'Any Client' : c}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.filterRow}>
          <Activity size={16} color={colors.textMuted} style={{ marginRight: 8 }} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {statuses.map(s => (
              <TouchableOpacity key={s} onPress={() => setSelectedStatus(s)} style={[styles.filterChip, selectedStatus === s && styles.filterChipActive]}>
                <Text style={[styles.filterText, selectedStatus === s && styles.filterTextActive]}>{s}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      <Text style={styles.resultsLabel}>
        {filteredTasks.length} tasks scheduled for {format(selectedDate, 'MMMM d')}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.glowBase} />

      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredTasks}
          keyExtractor={item => item.Task_Id}
          ListHeaderComponent={ListHeader}
          contentContainerStyle={{ padding: 24, paddingBottom: 120 }}
          renderItem={({ item }) => (
            <TaskCard 
              task={item} 
              onPress={() => { setSelectedTask(item); setIsModalVisible(true); }} 
              onRefresh={fetchData} 
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={styles.emptyIconBox}>
                <Filter color={colors.primaryLight} size={40} />
              </View>
              <Text style={styles.emptyTitle}>No tasks match criteria</Text>
              <Text style={styles.emptySubtitle}>Try selecting a different date or clearing filters</Text>
            </View>
          }
        />
      )}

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
  container: { flex: 1, backgroundColor: colors.background, position: 'relative' },
  glowBase: { position: 'absolute', top: 50, left: -100, width: 300, height: 300, borderRadius: 150, backgroundColor: colors.primary, opacity: 0.15, filter: 'blur(60px)' },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, paddingTop: 16 },
  pageTitle: { fontSize: 26, fontWeight: '800', color: colors.textPrimary, letterSpacing: 1 },
  monthPills: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: colors.glassBorder },
  monthNavBtn: { padding: 4 },
  monthNavText: { color: colors.textMuted, fontSize: 16, fontWeight: '800' },
  monthYearText: { color: colors.primaryLight, fontSize: 14, fontWeight: '800', marginHorizontal: 12 },
  
  calendarContainer: { marginBottom: 24, backgroundColor: colors.surface, borderRadius: 24, padding: 16, borderWidth: 1, borderColor: colors.glassBorder, ...shadows.soft },
  weekDays: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  weekDayText: { width: '14.28%', textAlign: 'center', color: colors.textMuted, fontSize: 13, fontWeight: '700' },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCellContainer: { width: '14.28%', height: 50, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
  dayBlank: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'transparent' },
  dayCell: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.surfaceLight, position: 'relative' },
  dayCellSelected: { backgroundColor: colors.primary, ...shadows.glow },
  dayText: { fontSize: 15, fontWeight: '600', color: colors.textSecondary },
  
  taskIndicatorsRow: { flexDirection: 'row', position: 'absolute', bottom: 4, gap: 2 },
  taskDot: { width: 4, height: 4, borderRadius: 2 },

  filtersSection: { backgroundColor: colors.surface, borderRadius: 24, padding: 20, marginBottom: 24, borderWidth: 1, borderColor: colors.glassBorder, ...shadows.soft },
  filterRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, backgroundColor: colors.surfaceLight, marginRight: 10, borderWidth: 1, borderColor: colors.glassBorder },
  filterChipActive: { backgroundColor: 'rgba(124, 58, 237, 0.2)', borderColor: colors.primaryLight },
  filterText: { fontSize: 12, color: colors.textSecondary, fontWeight: '600', letterSpacing: 0.5 },
  filterTextActive: { color: colors.primaryLight, fontWeight: '800' },

  resultsLabel: { fontSize: 14, color: colors.primaryLight, fontWeight: '700', letterSpacing: 1, marginBottom: 16, textTransform: 'uppercase' },

  emptyState: { alignItems: 'center', marginTop: 40 },
  emptyIconBox: { width: 80, height: 80, borderRadius: 24, backgroundColor: colors.surface, justifyContent: 'center', alignItems: 'center', marginBottom: 20, borderWidth: 1, borderColor: colors.glassBorder },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: colors.textPrimary, letterSpacing: 1 },
  emptySubtitle: { fontSize: 13, color: colors.textMuted, marginTop: 8, letterSpacing: 0.5 },
});

export default CalendarScreen;
