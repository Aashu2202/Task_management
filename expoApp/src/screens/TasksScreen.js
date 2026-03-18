import React, { useState, useEffect, useRef } from 'react';
import { 
  View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, 
  Alert, TextInput, ScrollView, Animated 
} from 'react-native';
import { Plus, Search, Sparkles } from 'lucide-react-native';
import { colors, shadows } from '../theme/colors';
import api from '../services/api';
import TaskCard from '../components/TaskCard';
import TaskForm from '../components/TaskForm';

const TasksScreen = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const fabAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fetchTasks();
    Animated.spring(fabAnim, { toValue: 1, friction: 5, useNativeDriver: true }).start();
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

  const handleCreateTask = async (data) => {
    setSubmitting(true);
    try {
      await api.post('/tasks', data);
      setIsModalVisible(false);
      fetchTasks();
    } catch (error) {
      Alert.alert('Error', 'Failed to create task');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateTask = async (taskId, data) => {
    setSubmitting(true);
    try {
      await api.put(`/tasks/${taskId}`, data);
      setIsModalVisible(false);
      setSelectedTask(null);
      fetchTasks();
    } catch (error) {
      Alert.alert('Error', 'Failed to update task');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredTasks = tasks.filter(task => {
    const matchesSearch = task.Title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         (task.Description?.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesFilter = filterStatus === 'All' || task.Status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const filterOptions = [
    { label: 'All', value: 'All', color: colors.primary },
    { label: 'Pending', value: 'Pending', color: colors.pending },
    { label: 'Active', value: 'In Progress', color: colors.inProgress },
    { label: 'Hold', value: 'Hold', color: colors.danger },
    { label: 'Done', value: 'Completed', color: colors.success },
  ];

  const ListHeader = () => (
    <View style={styles.header}>
      <Text style={styles.pageTitle}>TASKS</Text>
      <Text style={styles.taskCount}>{filteredTasks.length} objectives active</Text>

      {/* Search */}
      <View style={styles.searchBox}>
        <Search size={20} color={colors.textMuted} />
        <TextInput 
          style={styles.searchInput} 
          placeholder="Search mission logs..." 
          placeholderTextColor={colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Filters */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterBar}>
        {filterOptions.map(opt => (
          <TouchableOpacity 
            key={opt.value} 
            style={[styles.filterChip, filterStatus === opt.value && { backgroundColor: opt.color, borderColor: opt.color, ...shadows.glow }]} 
            onPress={() => setFilterStatus(opt.value)}
          >
            <Text style={[styles.filterText, filterStatus === opt.value && { color: colors.white }]}>{opt.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.glowBase} />

      {loading && !tasks.length ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filteredTasks}
          keyExtractor={(item) => item.Task_Id}
          renderItem={({ item }) => (
            <TaskCard 
              task={item} 
              onPress={() => { setSelectedTask(item); setIsModalVisible(true); }} 
              onRefresh={fetchTasks}
            />
          )}
          ListHeaderComponent={ListHeader}
          contentContainerStyle={{ padding: 24, paddingBottom: 110 }}
          refreshing={loading}
          onRefresh={fetchTasks}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={styles.emptyIconBox}>
                <Sparkles color={colors.primaryLight} size={48} />
              </View>
              <Text style={styles.emptyTitle}>No signals found</Text>
              <Text style={styles.emptySubtitle}>Tap + to initialize a new task</Text>
            </View>
          }
        />
      )}

      {/* FAB */}
      <Animated.View style={[styles.fabContainer, { transform: [{ scale: fabAnim }] }]}>
        <TouchableOpacity style={styles.fab} onPress={() => { setSelectedTask(null); setIsModalVisible(true); }} activeOpacity={0.85}>
          <Plus color={colors.white} size={28} strokeWidth={3} />
        </TouchableOpacity>
      </Animated.View>

      {isModalVisible && (
        <TaskForm 
          visible={isModalVisible} 
          onClose={() => { setIsModalVisible(false); setSelectedTask(null); }}
          onSubmit={selectedTask ? (data) => handleUpdateTask(selectedTask.Task_Id, data) : handleCreateTask}
          initialData={selectedTask}
          loading={submitting}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, position: 'relative' },
  glowBase: { position: 'absolute', top: -100, right: -100, width: 300, height: 300, borderRadius: 150, backgroundColor: colors.primary, opacity: 0.1, filter: 'blur(50px)' },

  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: { marginBottom: 24, paddingTop: 16 },
  pageTitle: { fontSize: 28, fontWeight: '800', color: colors.textPrimary, letterSpacing: 2 },
  taskCount: { fontSize: 13, color: colors.primaryLight, marginTop: 4, marginBottom: 24, textTransform: 'uppercase', letterSpacing: 1.5, fontWeight: '700' },

  searchBox: { 
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, 
    borderRadius: 20, paddingHorizontal: 20, height: 56, marginBottom: 20, 
    borderWidth: 1, borderColor: colors.glassBorder, ...shadows.soft 
  },
  searchInput: { flex: 1, marginLeft: 16, fontSize: 16, color: colors.textPrimary },

  filterBar: { marginBottom: 16 },
  filterChip: { 
    paddingVertical: 10, paddingHorizontal: 24, borderRadius: 20, 
    backgroundColor: colors.surface, marginRight: 12, borderWidth: 1, borderColor: colors.glassBorder 
  },
  filterText: { color: colors.textSecondary, fontWeight: '700', fontSize: 13, letterSpacing: 0.5 },

  fabContainer: { position: 'absolute', right: 24, bottom: 90 }, // Higher because of new nav bar
  fab: { 
    backgroundColor: colors.primary, width: 64, height: 64, borderRadius: 24, 
    justifyContent: 'center', alignItems: 'center', ...shadows.glow,
    borderWidth: 1, borderColor: colors.primaryLight 
  },

  emptyState: { alignItems: 'center', marginTop: 80 },
  emptyIconBox: { width: 100, height: 100, borderRadius: 30, backgroundColor: colors.surface, justifyContent: 'center', alignItems: 'center', marginBottom: 24, borderWidth: 1, borderColor: colors.glassBorder, ...shadows.glow },
  emptyTitle: { fontSize: 24, fontWeight: '800', color: colors.textPrimary, letterSpacing: 1 },
  emptySubtitle: { fontSize: 15, color: colors.textMuted, marginTop: 8, letterSpacing: 0.5 },
});

export default TasksScreen;
