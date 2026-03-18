import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isSameMonth } from 'date-fns';
import { ChevronLeft, ChevronRight, X } from 'lucide-react-native';
import { colors, shadows } from '../theme/colors';

const CustomDatePicker = ({ visible, mode = 'date', date, onConfirm, onCancel }) => {
  const [currentDate, setCurrentDate] = useState(date || new Date());
  
  // Time state
  const [hours, setHours] = useState(date ? format(date, 'HH') : '09');
  const [minutes, setMinutes] = useState(date ? format(date, 'mm') : '00');

  useEffect(() => {
    if (visible && date) {
      setCurrentDate(date);
      setHours(format(date, 'HH'));
      setMinutes(format(date, 'mm'));
    }
  }, [visible, date]);

  // Calendar Logic
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  
  // Create empty slots for days before the 1st of the month
  const startingDayIndex = monthStart.getDay(); 
  const blankDays = Array(startingDayIndex).fill(null);
  
  const handleSave = () => {
    if (mode === 'date') {
      onConfirm(currentDate);
    } else {
      const newDate = new Date();
      newDate.setHours(parseInt(hours, 10), parseInt(minutes, 10), 0);
      onConfirm(newDate);
    }
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.container}>
          <TouchableOpacity onPress={onCancel} style={styles.closeBtn}>
            <X color={colors.textMuted} size={20} />
          </TouchableOpacity>

          <Text style={styles.title}>{mode === 'date' ? 'Select Date' : 'Set Time'}</Text>

          {mode === 'date' ? (
            <View>
              <View style={styles.monthHeader}>
                <TouchableOpacity onPress={() => setCurrentDate(subMonths(currentDate, 1))} style={styles.navBtn}>
                  <ChevronLeft color={colors.primaryLight} size={24} />
                </TouchableOpacity>
                <Text style={styles.monthText}>{format(currentDate, 'MMMM yyyy')}</Text>
                <TouchableOpacity onPress={() => setCurrentDate(addMonths(currentDate, 1))} style={styles.navBtn}>
                  <ChevronRight color={colors.primaryLight} size={24} />
                </TouchableOpacity>
              </View>

              <View style={styles.weekDays}>
                {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
                  <Text key={d} style={styles.weekDayText}>{d}</Text>
                ))}
              </View>

              <View style={styles.daysGrid}>
                {blankDays.map((_, i) => <View key={`blank-${i}`} style={styles.dayCell} />)}
                {daysInMonth.map((d, i) => {
                  const isSelected = isSameDay(d, currentDate);
                  return (
                    <TouchableOpacity 
                      key={i} 
                      style={[styles.dayCell, isSelected && styles.dayCellSelected]}
                      onPress={() => setCurrentDate(d)}
                    >
                      <Text style={[styles.dayText, isSelected && { color: colors.white }]}>
                        {format(d, 'd')}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>
            </View>
          ) : (
            <View style={styles.timeContainer}>
              <View style={styles.timeColumn}>
                <Text style={styles.timeLabel}>Hour</Text>
                <ScrollView style={styles.timeScroll} showsVerticalScrollIndicator={false}>
                  {Array.from({ length: 24 }).map((_, i) => {
                    const h = i < 10 ? `0${i}` : `${i}`;
                    const isSelected = hours === h;
                    return (
                      <TouchableOpacity key={h} onPress={() => setHours(h)} style={[styles.timeSlot, isSelected && styles.timeSlotSelected]}>
                        <Text style={[styles.timeText, isSelected && { color: colors.white }]}>{h}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
              
              <Text style={styles.colon}>:</Text>

              <View style={styles.timeColumn}>
                <Text style={styles.timeLabel}>Minute</Text>
                <ScrollView style={styles.timeScroll} showsVerticalScrollIndicator={false}>
                  {Array.from({ length: 12 }).map((_, i) => {
                    const m = i * 5 < 10 ? `0${i * 5}` : `${i * 5}`;
                    const isSelected = minutes === m;
                    return (
                      <TouchableOpacity key={m} onPress={() => setMinutes(m)} style={[styles.timeSlot, isSelected && styles.timeSlotSelected]}>
                        <Text style={[styles.timeText, isSelected && { color: colors.white }]}>{m}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            </View>
          )}

          <TouchableOpacity style={styles.confirmBtn} onPress={handleSave}>
            <Text style={styles.confirmText}>CONFIRM</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(5, 5, 10, 0.8)', justifyContent: 'center', alignItems: 'center' },
  container: { width: 320, backgroundColor: colors.surface, borderRadius: 24, padding: 24, borderWidth: 1, borderColor: colors.glassBorder, ...shadows.glow },
  closeBtn: { position: 'absolute', top: 16, right: 16, zIndex: 10, padding: 8 },
  title: { fontSize: 18, fontWeight: '800', color: colors.textPrimary, marginBottom: 24, textAlign: 'center', letterSpacing: 1 },
  
  // Date Picker
  monthHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  monthText: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  navBtn: { padding: 4, backgroundColor: colors.surfaceLight, borderRadius: 12 },
  weekDays: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  weekDayText: { width: 35, textAlign: 'center', color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.28%', height: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 4 },
  dayCellSelected: { backgroundColor: colors.primary, borderRadius: 20 },
  dayText: { fontSize: 14, color: colors.textSecondary, fontWeight: '500' },

  // Time Picker
  timeContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', height: 200, marginBottom: 20 },
  timeColumn: { width: 80, height: '100%' },
  timeScroll: { flex: 1 },
  timeLabel: { textAlign: 'center', color: colors.textMuted, fontSize: 12, marginBottom: 10, fontWeight: '600' },
  timeSlot: { height: 45, justifyContent: 'center', alignItems: 'center', borderRadius: 12, marginBottom: 4 },
  timeSlotSelected: { backgroundColor: colors.primary },
  timeText: { fontSize: 18, color: colors.textSecondary, fontWeight: '600' },
  colon: { fontSize: 32, color: colors.textPrimary, fontWeight: '800', marginHorizontal: 20, paddingBottom: 20 },

  confirmBtn: { width: '100%', height: 50, backgroundColor: colors.primary, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginTop: 10 },
  confirmText: { color: colors.white, fontWeight: '800', fontSize: 14, letterSpacing: 1 }
});

export default CustomDatePicker;
