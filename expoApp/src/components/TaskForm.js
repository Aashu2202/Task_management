import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, ScrollView, TouchableOpacity, Alert, Platform, ActivityIndicator } from 'react-native';
import CustomDatePicker from './CustomDatePicker';
import { format } from 'date-fns';
import { colors, shadows } from '../theme/colors';
import Input from './Input';
import Button from './Button';
import api from '../services/api';
import { X, User, Activity, Paperclip, CheckCircle } from 'lucide-react-native';
import * as DocumentPicker from 'expo-document-picker';

const TaskForm = ({ visible, onClose, onSubmit, initialData = null, loading }) => {
  const [title, setTitle] = useState(initialData?.Title || '');
  const [description, setDescription] = useState(initialData?.Description || '');
  const [clientName, setClientName] = useState(initialData?.Client_Name || '');
  const [systemName, setSystemName] = useState(initialData?.System_Name || '');
  const [taskType, setTaskType] = useState(initialData?.Task_Type || 'Bug');
  const [assignedPersonName, setAssignedPersonName] = useState(initialData?.Assigned_Person_Name || '');
  const [responsibleMemberIds, setResponsibleMemberIds] = useState(initialData?.members?.map(m => m.User_Id) || []);
  const [deadline, setDeadline] = useState(initialData?.Deadline ? new Date(initialData.Deadline) : null);
  const [assignedDate, setAssignedDate] = useState(initialData?.Assigned_Date ? new Date(initialData.Assigned_Date) : new Date());
  const [startTime, setStartTime] = useState(initialData?.Start_Time ? new Date(initialData.Start_Time) : null);
  const [endTime, setEndTime] = useState(initialData?.End_Time ? new Date(initialData.End_Time) : null);
  const [priority, setPriority] = useState(initialData?.Priority || 'Medium');
  const [status, setStatus] = useState(initialData?.Status || 'Pending');
  const [remark, setRemark] = useState(initialData?.Remark || '');
  const [attachment, setAttachment] = useState(initialData?.Attachment_URL || null);
  const [proofAttachment, setProofAttachment] = useState(initialData?.Proof_URL || null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadingProof, setUploadingProof] = useState(false);

  const [users, setUsers] = useState([]);
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
  const [dateField, setDateField] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users');
      setUsers(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleConfirm = (date) => {
    if (dateField === 'deadline') setDeadline(date);
    if (dateField === 'assigned') setAssignedDate(date);
    if (dateField === 'start') setStartTime(date);
    if (dateField === 'end') setEndTime(date);
    setDatePickerVisibility(false);
  };

  const handlePickFile = async (isProof = false) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({});
      if (!result.canceled && result.assets?.[0]) {
        uploadFile(result.assets[0], isProof);
      }
    } catch (err) {
      console.log('File picker cancelled/failed', err);
    }
  };

  const uploadFile = async (fileItem, isProof) => {
    isProof ? setUploadingProof(true) : setUploadingFile(true);
    let formData = new FormData();
    formData.append('file', {
      uri: fileItem.uri,
      name: fileItem.name,
      type: fileItem.mimeType || 'application/octet-stream'
    });
    
    try {
      const response = await api.post('/upload', formData);
      isProof ? setProofAttachment(response.data.url) : setAttachment(response.data.url);
    } catch (e) {
      Alert.alert('Upload failed', 'Ensure backend upload limits & env vars are set.');
    } finally {
      isProof ? setUploadingProof(false) : setUploadingFile(false);
    }
  };

  const handleSave = () => {
    if (!title) { Alert.alert('Error', 'Title is required'); return; }
    onSubmit({
      Title: title,
      Description: description,
      Client_Name: clientName,
      System_Name: systemName,
      Task_Type: taskType,
      Assigned_Person_Name: assignedPersonName,
      memberIds: responsibleMemberIds,
      Deadline: deadline,
      Assigned_Date: assignedDate,
      Start_Time: startTime,
      End_Time: endTime,
      Priority: priority,
      Status: status,
      Remark: remark,
      Attachment_URL: attachment,
      Proof_URL: proofAttachment
    });
  };

  const toggleMember = (id) => {
    if (responsibleMemberIds.includes(id)) {
      setResponsibleMemberIds(responsibleMemberIds.filter(m => m !== id));
    } else {
      setResponsibleMemberIds([...responsibleMemberIds, id]);
    }
  };

  const Pill = ({ label, value, current, onSelect, activeColor }) => (
    <TouchableOpacity
      style={[styles.pill, current === value && { backgroundColor: activeColor || colors.primary, borderColor: activeColor || colors.primary }]}
      onPress={() => onSelect(value)}
    >
      <Text style={[styles.pillText, current === value && { color: colors.white }]}>{label}</Text>
    </TouchableOpacity>
  );

  const taskTypes = ['Bug', 'Add-on', 'New Req.', 'Error'];
  const statuses = ['Pending', 'In Progress', 'Completed', 'Hold'];

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.content}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View>
              <Text style={styles.formTitle}>{initialData ? 'EDIT TASK' : 'NEW TASK'}</Text>
              <Text style={styles.formSubtitle}>Configure details and assignments</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}><X color={colors.textPrimary} size={24} /></TouchableOpacity>
          </View>

          <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
            <Input label="Client Name" value={clientName} onChangeText={setClientName} placeholder="E.g. Acme Corp" />
            <Input label="System Name" value={systemName} onChangeText={setSystemName} placeholder="E.g. Billing Portal" />

            <Text style={styles.label}>TASK TYPE</Text>
            <View style={styles.pillRow}>
              {taskTypes.map(t => (
                <Pill key={t} label={t} value={t} current={taskType} onSelect={setTaskType} activeColor={colors.primary} />
              ))}
            </View>

            <Input label="Task Title" value={title} onChangeText={setTitle} placeholder="What needs to be done?" />
            <Input label="Description" value={description} onChangeText={setDescription} placeholder="Include constraints & details..." multiline />

            <Input label="Assigned Person Name" value={assignedPersonName} onChangeText={setAssignedPersonName} placeholder="Text field assignment..." />

            <Text style={styles.label}><User size={14} color={colors.primaryLight} style={{ marginRight: 6 }} /> RESPONSIBLE MEMBERS</Text>
            <View style={styles.memberSelection}>
              {users.map(u => (
                <TouchableOpacity
                  key={u.User_Id}
                  style={[styles.memberBadge, responsibleMemberIds.includes(u.User_Id) && styles.memberBadgeActive]}
                  onPress={() => toggleMember(u.User_Id)}
                >
                  <Text style={[styles.memberText, responsibleMemberIds.includes(u.User_Id) && { color: colors.white }]}>
                    {u.First_Name} {u.Last_Name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}><Activity size={14} color={colors.primaryLight} style={{ marginRight: 6 }} /> STATUS</Text>
            <View style={styles.pillRow}>
              {statuses.map(s => (
                <Pill key={s} label={s} value={s} current={status} onSelect={setStatus} activeColor={s === 'In Progress' ? colors.primary : s === 'Completed' ? colors.success : s === 'Hold' ? colors.danger : colors.pending} />
              ))}
            </View>

            <View style={styles.timelineSection}>
              <Text style={styles.timelineTitle}>TIMELINE</Text>

              <View style={styles.dateGrid}>
                <View style={{ width: '48%' }}>
                  <Text style={styles.dateLabel}>Assigned Date</Text>
                  <TouchableOpacity style={styles.dateInput} onPress={() => { setDateField('assigned'); setDatePickerVisibility(true); }}>
                    <Text style={styles.dateText}>{format(assignedDate, 'dd MMM, yy')}</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ width: '48%' }}>
                  <Text style={styles.dateLabel}>Deadline</Text>
                  <TouchableOpacity style={styles.dateInput} onPress={() => { setDateField('deadline'); setDatePickerVisibility(true); }}>
                    <Text style={[styles.dateText, !deadline && { color: colors.textMuted }]}>{deadline ? format(deadline, 'dd MMM, yy') : 'Set Date'}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.dateGrid}>
                <View style={{ width: '48%' }}>
                  <Text style={styles.dateLabel}>Start Time (Opt)</Text>
                  <TouchableOpacity style={styles.dateInput} onPress={() => { setDateField('start'); setDatePickerVisibility(true); }}>
                    <Text style={[styles.dateText, !startTime && { color: colors.textMuted }]}>{startTime ? format(startTime, 'HH:mm') : '--:--'}</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ width: '48%' }}>
                  <Text style={styles.dateLabel}>End Time (Opt)</Text>
                  <TouchableOpacity style={styles.dateInput} onPress={() => { setDateField('end'); setDatePickerVisibility(true); }}>
                    <Text style={[styles.dateText, !endTime && { color: colors.textMuted }]}>{endTime ? format(endTime, 'HH:mm') : '--:--'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <Input label="Remark" value={remark} onChangeText={setRemark} placeholder="Additional notes..." />

            <View style={{ marginBottom: 24, marginTop: 8 }}>
              <Text style={styles.label}><Paperclip size={14} color={colors.primaryLight} style={{ marginRight: 6 }} /> REFERENCE ATTACHMENT</Text>
              {attachment ? (
                <View style={styles.attachmentSuccess}>
                   <CheckCircle color={colors.success} size={20} />
                   <Text style={{ color: colors.success, fontSize: 13, fontWeight: '700', marginLeft: 8 }}>File Attached</Text>
                   <TouchableOpacity onPress={() => setAttachment(null)} style={{ marginLeft: 'auto' }}><X color={colors.danger} size={18}/></TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity style={styles.uploadBtn} onPress={() => handlePickFile(false)} disabled={uploadingFile}>
                  {uploadingFile ? <ActivityIndicator color={colors.primaryLight} /> : <Text style={styles.uploadBtnText}>+ Choose File</Text>}
                </TouchableOpacity>
              )}
            </View>

            {status === 'Completed' && (
              <View style={{ marginBottom: 24, marginTop: 8 }}>
                <Text style={styles.label}><CheckCircle size={14} color={colors.success} style={{ marginRight: 6 }} /> COMPLETION PROOF</Text>
                {proofAttachment ? (
                  <View style={styles.attachmentSuccess}>
                     <CheckCircle color={colors.success} size={20} />
                     <Text style={{ color: colors.success, fontSize: 13, fontWeight: '700', marginLeft: 8 }}>Proof Uploaded</Text>
                     <TouchableOpacity onPress={() => setProofAttachment(null)} style={{ marginLeft: 'auto' }}><X color={colors.danger} size={18}/></TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity style={[styles.uploadBtn, { borderColor: 'rgba(34, 197, 94, 0.5)' }]} onPress={() => handlePickFile(true)} disabled={uploadingProof}>
                    {uploadingProof ? <ActivityIndicator color={colors.success} /> : <Text style={[styles.uploadBtnText, { color: colors.success }]}>+ Upload Proof</Text>}
                  </TouchableOpacity>
                )}
              </View>
            )}

            <Button title={initialData ? 'UPDATE TASK' : 'CREATE TASK'} onPress={handleSave} loading={loading} style={{ marginVertical: 32 }} />
          </ScrollView>

          <CustomDatePicker
            visible={isDatePickerVisible}
            mode={dateField === 'start' || dateField === 'end' ? 'time' : 'date'}
            date={
              dateField === 'start' ? startTime :
              dateField === 'end' ? endTime :
              dateField === 'deadline' ? deadline :
              assignedDate
            }
            onConfirm={handleConfirm}
            onCancel={() => setDatePickerVisibility(false)}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  content: { backgroundColor: colors.surface, height: '95%', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, borderWidth: 1, borderColor: colors.glassBorder, ...shadows.glow },
  handle: { width: 48, height: 6, borderRadius: 3, backgroundColor: colors.glassBorder, alignSelf: 'center', marginBottom: 24 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 },
  formTitle: { fontSize: 26, fontWeight: '800', color: colors.textPrimary, letterSpacing: 1 },
  formSubtitle: { fontSize: 13, color: colors.primaryLight, marginTop: 4, letterSpacing: 0.5, textTransform: 'uppercase' },
  closeBtn: { padding: 8, backgroundColor: colors.surfaceLight, borderRadius: 14, borderWidth: 1, borderColor: colors.glassBorder },
  label: { fontSize: 13, fontWeight: '700', color: colors.textMuted, marginBottom: 14, marginTop: 12, letterSpacing: 1.5, flexDirection: 'row', alignItems: 'center' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  pill: { paddingVertical: 10, paddingHorizontal: 18, borderRadius: 16, backgroundColor: colors.surfaceLight, borderWidth: 1, borderColor: colors.glassBorder },
  pillText: { color: colors.textSecondary, fontWeight: '700', fontSize: 13, letterSpacing: 0.5 },
  memberSelection: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  memberBadge: { padding: 10, paddingHorizontal: 16, borderRadius: 14, backgroundColor: colors.surfaceLight, borderWidth: 1, borderColor: colors.glassBorder },
  memberBadgeActive: { backgroundColor: colors.primary, borderColor: colors.primaryLight, ...shadows.glow },
  memberText: { fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
  timelineSection: { marginTop: 16, marginBottom: 24, backgroundColor: colors.surfaceLight, borderRadius: 24, padding: 20, borderWidth: 1, borderColor: colors.glassBorder },
  timelineTitle: { fontSize: 14, fontWeight: '800', color: colors.primaryLight, marginBottom: 20, letterSpacing: 1.5 },
  dateGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  dateLabel: { fontSize: 12, color: colors.textMuted, marginBottom: 8, fontWeight: '600', letterSpacing: 0.5 },
  dateInput: { height: 50, borderRadius: 14, backgroundColor: colors.surface, justifyContent: 'center', paddingHorizontal: 16, borderWidth: 1, borderColor: colors.glassBorder },
  dateText: { fontSize: 15, color: colors.textPrimary, fontWeight: '700' },
  uploadBtn: { height: 56, borderWidth: 1, borderColor: colors.glassBorder, borderRadius: 16, backgroundColor: colors.surfaceLight, justifyContent: 'center', alignItems: 'center', borderStyle: 'dashed' },
  uploadBtnText: { color: colors.primaryLight, fontWeight: '700', fontSize: 13, textTransform: 'uppercase', letterSpacing: 1 },
  attachmentSuccess: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(34, 197, 94, 0.1)', padding: 16, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(34, 197, 94, 0.2)' }
});

export default TaskForm;
