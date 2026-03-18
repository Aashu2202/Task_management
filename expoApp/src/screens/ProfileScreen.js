import React, { useState, useEffect, useRef } from 'react';
import { 
  View, Text, StyleSheet, Image, TouchableOpacity, ScrollView, 
  ActivityIndicator, Alert, Animated, Platform, Modal
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { colors, shadows } from '../theme/colors';
import { 
  User, Camera, LogOut, ChevronRight, Briefcase, Mail, Phone, 
  Calendar as CalIcon, MapPin, Shield, Award, Edit3, X, Save, DollarSign, Folder
} from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import api from '../services/api';
import Button from '../components/Button';
import Input from '../components/Input';
import CustomDatePicker from '../components/CustomDatePicker';
import { format } from 'date-fns';

const ProfileItem = ({ icon, label, value }) => (
  <View style={styles.profileItem}>
    <View style={styles.iconBox}>{icon}</View>
    <View style={styles.itemContent}>
      <Text style={styles.itemLabel}>{label}</Text>
      <Text style={styles.itemValue}>{value || '—'}</Text>
    </View>
  </View>
);

const allFields = [
  { key: 'First_Name', label: 'First Name', category: 'Personal' },
  { key: 'Last_Name', label: 'Last Name', category: 'Personal' },
  { key: 'Gender', label: 'Gender', category: 'Personal' },
  { key: 'Marital_Status', label: 'Marital Status', category: 'Personal' },
  { key: 'Nationality', label: 'Nationality', category: 'Personal' },
  { key: 'Personal_Email', label: 'Personal Email', category: 'Contact' },
  { key: 'Mobile_Number', label: 'Mobile Number', category: 'Contact' },
  { key: 'Emergency_Mobile_No', label: 'Emergency Contact', category: 'Contact' },
  { key: 'Address', label: 'Address', category: 'Contact' },
  { key: 'City', label: 'City', category: 'Contact' },
  { key: 'State', label: 'State', category: 'Contact' },
  { key: 'Designation', label: 'Designation', category: 'Work' },
  { key: 'Department', label: 'Department', category: 'Work' },
  { key: 'Role', label: 'Role', category: 'Work' },
  { key: 'Manager', label: 'Manager', category: 'Work' },
  { key: 'Theme', label: 'Theme Preference', category: 'Work' },
  { key: 'Salary', label: 'Base Salary', category: 'Financial' },
  { key: 'Current_Salary', label: 'Current Salary', category: 'Financial' },
  { key: 'Last_Increment', label: 'Last Increment', category: 'Financial' },
  { key: 'Contract', label: 'Contract Type', category: 'Financial' },
];

const dateFields = [
  { key: 'Date_of_Birth', label: 'Date of Birth' },
  { key: 'Joining_Date', label: 'Joining Date' },
  { key: 'Anniversary_Date', label: 'Anniversary Date' }
];

const ProfileScreen = () => {
  const { user, logout, setUser } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profileData, setProfileData] = useState(user);
  const [isEditing, setIsEditing] = useState(false);
  const [editFormData, setEditFormData] = useState({});
  const [dateFieldOpen, setDateFieldOpen] = useState(null);
  const [showImageOptions, setShowImageOptions] = useState(false);
  const [activeTab, setActiveTab] = useState('Personal Info');
  const [userTasks, setUserTasks] = useState([]);
  const [profileImgError, setProfileImgError] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    fetchProfile();
    fetchTasks();
    Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, []);

  const fetchTasks = async () => {
    try {
      const response = await api.get('/tasks');
      setUserTasks(response.data);
    } catch (error) {
       console.log("Failed to load tasks for work schedule block");
    }
  };

  const fetchProfile = async () => {
    try {
      const response = await api.get('/users/profile');
      setProfileData(response.data);
      setUser(response.data);
      setEditFormData(response.data);
    } catch (error) {
      console.error(error);
    }
  };

  const handleImageUpload = async (uri) => {
    try {
      setUploading(true);
      const formData = new FormData();
      console.log('Environment:', Platform.OS);
      console.log('Constructing FormData for URI:', uri);
      
      // On web, we must convert the blob URI to a real Blob object
      // On mobile, we use the {uri, name, type} object format
      if (Platform.OS === 'web' || uri.startsWith('blob:') || uri.startsWith('data:')) {
        const response = await fetch(uri);
        const blob = await response.blob();
        console.log('Blob successfully created:', blob.size, blob.type);
        formData.append('file', blob, 'profile.jpg');
      } else {
        formData.append('file', {
          uri: uri,
          name: 'profile.jpg',
          type: 'image/jpeg',
        });
      }
      
      console.log('Sending upload request to backend...');

      const uploadRes = await api.post('/upload', formData);

      const updatedUser = await api.put('/users/profile', { Profile_Photo_URL: uploadRes.data.url });
      setProfileData(updatedUser.data);
      setUser(updatedUser.data);
      setProfileImgError(false); // Reset error state on successful upload
    } catch (error) {
      console.error('Upload Error:', error);
      Alert.alert('Error', 'Failed to update photo. ' + (error.response?.data?.error || ''));
    } finally {
      setUploading(false);
    }
  };

  const pickImage = async () => {
    setShowImageOptions(false);
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
    if (!result.canceled) {
      handleImageUpload(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    setShowImageOptions(false);
    
    // Request permission first
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Camera permission is required to take a photo.');
      return;
    }

    let result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });
    if (!result.canceled) {
      handleImageUpload(result.assets[0].uri);
    }
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      const { User_Id, Created_at, Updated_at, ...updatePayload } = editFormData;
      const updatedUser = await api.put('/users/profile', updatePayload);
      setProfileData(updatedUser.data);
      setUser(updatedUser.data);
      setIsEditing(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to update profile details');
    } finally {
      setSaving(false);
    }
  };

  const startEditing = () => {
    setEditFormData(profileData || {});
    setIsEditing(true);
  };

  const getInitials = () => {
    const f = profileData?.First_Name?.[0] || '';
    const l = profileData?.Last_Name?.[0] || '';
    return (f + l).toUpperCase() || 'U';
  };

  const formatDateValue = (dateStr) => {
    if (!dateStr) return '—';
    try { return format(new Date(dateStr), 'dd MMM yyyy'); } 
    catch { return 'Invalid Date'; }
  };

  const getWeeklySchedule = () => {
    const today = new Date();
    // find nearest past Monday, etc. Simplified to just show Mon-Sun
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    
    return days.map((dayName, index) => {
      if (dayName === 'Sat' || dayName === 'Sun') return { day: dayName, content: 'weekend' };
      
      // Attempt to calculate time for this exact day of the *current* week
      // For simplicity, we filter tasks assigned on that specific day index.
      // JS getDay(): Sun=0, Mon=1, Tue=2, Wed=3, Thu=4, Fri=5, Sat=6
      const jsDayIndex = index === 6 ? 0 : index + 1; 
      
      // Filter tasks for this relative weekday from any active assigned_date
      let totalSecondsForDay = 0;
      userTasks.forEach(t => {
        const d = new Date(t.Assigned_Date || t.Created_at);
        if (d.getDay() === jsDayIndex) {
          totalSecondsForDay += t.Total_Time || 0;
        }
      });
      
      if (totalSecondsForDay === 0) return { day: dayName, content: 'No Data' };
      
      const hours = Math.floor(totalSecondsForDay / 3600);
      const minutes = Math.floor((totalSecondsForDay % 3600) / 60);
      return { day: dayName, content: `${hours > 0 ? hours + 'h ' : ''}${minutes}m` };
    });
  };

  const renderReadMode = () => (
    <View>
      {/* TABS MENU */}
      <View style={styles.tabsContainer}>
        {['Personal Info', 'Job Info', 'Work Schedule'].map(tab => (
          <TouchableOpacity 
            key={tab} 
            onPress={() => setActiveTab(tab)}
            style={[styles.tabBtn, activeTab === tab && styles.tabBtnActive]}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {activeTab === 'Personal Info' && (
        <Animated.View style={{ opacity: fadeAnim }}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Personal Details</Text>
            <View style={styles.card}>
              <ProfileItem icon={<User size={20} color={colors.primaryLight} />} label="Full Name" value={`${profileData?.First_Name || ''} ${profileData?.Last_Name || ''}`} />
              <ProfileItem icon={<CalIcon size={20} color={colors.accent} />} label="Date of Birth" value={formatDateValue(profileData?.Date_of_Birth)} />
              <ProfileItem icon={<User size={20} color={colors.info} />} label="Gender & Marital" value={`${profileData?.Gender || '—'} / ${profileData?.Marital_Status || '—'}`} />
              <ProfileItem icon={<CalIcon size={20} color={colors.danger} />} label="Anniversary" value={formatDateValue(profileData?.Anniversary_Date)} />
              <ProfileItem icon={<MapPin size={20} color={colors.warning} />} label="Nationality" value={profileData?.Nationality} />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Contact Information</Text>
            <View style={styles.card}>
              <ProfileItem icon={<Mail size={20} color={colors.primaryLight} />} label="Work Email" value={profileData?.Work_Email} />
              <ProfileItem icon={<Mail size={20} color={colors.textMuted} />} label="Personal Email" value={profileData?.Personal_Email} />
              <ProfileItem icon={<Phone size={20} color={colors.accent} />} label="Mobile Number" value={profileData?.Mobile_Number} />
              <ProfileItem icon={<Phone size={20} color={colors.danger} />} label="Emergency Contact" value={profileData?.Emergency_Mobile_No} />
              <ProfileItem icon={<MapPin size={20} color={colors.info} />} label="Full Address" value={[profileData?.Address, profileData?.City, profileData?.State].filter(Boolean).join(', ')} />
            </View>
          </View>
        </Animated.View>
      )}

      {activeTab === 'Job Info' && (
        <Animated.View style={{ opacity: fadeAnim }}>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Work & System</Text>
            <View style={styles.card}>
              <ProfileItem icon={<Briefcase size={20} color={colors.warning} />} label="Department & Role" value={`${profileData?.Department || '—'} / ${profileData?.Role || '—'}`} />
              <ProfileItem icon={<Award size={20} color={colors.primary} />} label="Manager" value={profileData?.Manager} />
              <ProfileItem icon={<CalIcon size={20} color={colors.success} />} label="Joining Date" value={formatDateValue(profileData?.Joining_Date)} />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Financials & Contract</Text>
            <View style={styles.card}>
              <ProfileItem icon={<DollarSign size={20} color={colors.success} />} label="Current Salary (Base)" value={`$${profileData?.Current_Salary || '—'} ($${profileData?.Salary || '—'} base)`} />
              <ProfileItem icon={<Award size={20} color={colors.warning} />} label="Last Increment" value={profileData?.Last_Increment ? `$${profileData.Last_Increment}` : '—'} />
              <ProfileItem icon={<Shield size={20} color={colors.info} />} label="Contract Details" value={profileData?.Contract} />
            </View>
          </View>
        </Animated.View>
      )}

      {activeTab === 'Work Schedule' && (
        <Animated.View style={{ opacity: fadeAnim }}>
          <View style={styles.section}>
            <View style={styles.card}>
              <ProfileItem icon={<Briefcase size={20} color={colors.primary} />} label="Shift" value="Morning" />
              <ProfileItem icon={<CalIcon size={20} color={colors.accent} />} label="Working Hours" value="9 AM - 6 PM" />
              <ProfileItem icon={<MapPin size={20} color={colors.success} />} label="Working Days" value="Monday to Friday" />
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Weekly Work Schedule</Text>
            <View style={styles.card}>
              {getWeeklySchedule().map((sch, i) => (
                <View key={i} style={[styles.profileItem, { borderBottomWidth: i === 6 ? 0 : 1 }]}>
                   <View style={styles.itemContent}>
                     <Text style={[styles.itemLabel, { fontSize: 15, textTransform: 'none' }]}>{sch.day}</Text>
                   </View>
                   <Text style={[
                     styles.itemValue, 
                     { fontSize: 14, fontWeight: '800' }, 
                     sch.content === 'weekend' ? { color: colors.primaryLight } : 
                     sch.content === 'No Data' ? { color: colors.textMuted } : { color: colors.success }
                   ]}>{sch.content}</Text>
                </View>
              ))}
            </View>
          </View>
        </Animated.View>
      )}

      <View style={styles.section}>
        <Button title="EDIT PROFILE" onPress={startEditing} icon={<Edit3 size={18} color={colors.white} />} style={{ marginBottom: 16 }} />
        <Button title="SIGN OUT" variant="ghost" onPress={logout} icon={<LogOut size={18} color={colors.danger} />} style={styles.logoutBtn} textStyle={{ color: colors.danger }} />
      </View>
    </View>
  );

  const renderEditMode = () => (
    <View style={styles.editContainer}>
      <View style={styles.editHeader}>
        <Text style={styles.editTitle}>Edit Profile Database</Text>
        <TouchableOpacity onPress={() => setIsEditing(false)} style={styles.closeEditBtn}>
          <X color={colors.textPrimary} size={24} />
        </TouchableOpacity>
      </View>

      {['Personal', 'Contact', 'Work', 'Financial'].map(category => (
        <View key={category} style={styles.editSection}>
          <Text style={styles.editSectionTitle}>{category} Details</Text>
          
          {/* Render Text Fields for Category */}
          {allFields.filter(f => f.category === category).map(field => (
            <Input
              key={field.key}
              label={field.label}
              value={editFormData[field.key] || ''}
              onChangeText={(txt) => setEditFormData({ ...editFormData, [field.key]: txt })}
              placeholder={`Enter ${field.label.toLowerCase()}`}
            />
          ))}

          {/* Render Date Fields for Category conditionally */}
          {category === 'Personal' && (
            <>
              {renderDateField('Date_of_Birth', 'Date of Birth')}
              {renderDateField('Anniversary_Date', 'Anniversary Date')}
            </>
          )}
          {category === 'Work' && (
             renderDateField('Joining_Date', 'Joining Date')
          )}
        </View>
      ))}

      <View style={styles.editActions}>
         <Button title="CANCEL" variant="ghost" onPress={() => setIsEditing(false)} style={{ flex: 1, marginRight: 16, borderColor: colors.glassBorder }} />
         <Button title="SAVE CHANGES" onPress={handleSaveProfile} loading={saving} style={{ flex: 2 }} icon={<Save size={18} color={colors.white} />} />
      </View>

      <CustomDatePicker
        visible={!!dateFieldOpen}
        mode="date"
        date={editFormData[dateFieldOpen] ? new Date(editFormData[dateFieldOpen]) : new Date()}
        onConfirm={(date) => {
          setEditFormData({ ...editFormData, [dateFieldOpen]: date.toISOString() });
          setDateFieldOpen(null);
        }}
        onCancel={() => setDateFieldOpen(null)}
      />
    </View>
  );

  const renderDateField = (key, label) => (
    <View style={{ marginBottom: 16 }}>
      <Text style={styles.dateFieldLabel}>{label}</Text>
      <TouchableOpacity style={styles.dateFieldInput} onPress={() => setDateFieldOpen(key)}>
        <Text style={[styles.dateFieldText, !editFormData[key] && { color: colors.textMuted }]}>
          {editFormData[key] ? format(new Date(editFormData[key]), 'dd MMMM yyyy') : 'Select Date'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
      <Animated.View style={{ opacity: fadeAnim }}>
        {/* Header Background */}
        <View style={styles.headerBackground}>
          <View style={styles.glowOrb1} />
          <View style={styles.glowOrb2} />
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <Text style={styles.empIdHeader}>emp Id: {profileData?.User_Id?.split('-')[0] || '0000000'}</Text>
          
          <View style={styles.headerFlexRow}>
            {/* Left: Avatar Section */}
            <View style={styles.avatarContainer}>
              {profileData?.Profile_Photo_URL && !profileImgError ? (
                <Image 
                  source={{ uri: profileData.Profile_Photo_URL }} 
                  style={styles.avatar} 
                  onError={() => setProfileImgError(true)} 
                />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.initials}>{getInitials()}</Text>
                </View>
              )}
              {/* Green Activity Dot */}
              <View style={styles.activeDot} />

              {!isEditing && (
                <TouchableOpacity style={styles.cameraBtn} onPress={() => setShowImageOptions(true)} disabled={uploading}>
                  {uploading ? <ActivityIndicator color={colors.white} size="small" /> : <Camera color={colors.white} size={14} />}
                </TouchableOpacity>
              )}
            </View>

            {/* Right: Info Section */}
            <View style={styles.userInfoRight}>
               <View style={styles.nameRow}>
                 <Text style={styles.name} numberOfLines={2}>{profileData?.First_Name} {profileData?.Last_Name}</Text>
                 <Text style={styles.flagIcon}>
                   {profileData?.Nationality?.toLowerCase().includes('india') ? '🇮🇳' : '🌍'}
                 </Text>
               </View>
               <Text style={styles.infoText} numberOfLines={1}>{profileData?.Designation || 'Jr. software developer'}</Text>
               <Text style={styles.infoText} numberOfLines={1}>{profileData?.Work_Email}</Text>
               <Text style={styles.infoText}>{profileData?.Mobile_Number || 'No number set'}</Text>
               
               <View style={styles.bottomInfoRow}>
                 <Text style={styles.dateInfoText}>
                   {profileData?.Joining_Date ? new Date(profileData.Joining_Date).toISOString() : new Date().toISOString()}
                 </Text>
                 <Text style={styles.genderIcon}>
                   {profileData?.Gender?.toLowerCase() === 'female' ? '♀' : '♂'}
                 </Text>
               </View>
            </View>
          </View>
        </View>

        {isEditing ? renderEditMode() : renderReadMode()}

      </Animated.View>

      <Modal visible={showImageOptions} animationType="fade" transparent>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowImageOptions(false)}>
          <View style={styles.imageOptionsContent}>
             <Text style={styles.imageOptionsTitle}>Change Profile Photo</Text>
             <TouchableOpacity style={styles.imageOptionBtn} onPress={takePhoto}>
                <View style={[styles.iconBox, { backgroundColor: colors.surface, width: 40, height: 40 }]}><Camera color={colors.primaryLight} size={20} /></View>
                <Text style={styles.imageOptionText}>Open Device Camera</Text>
             </TouchableOpacity>
             <TouchableOpacity style={styles.imageOptionBtn} onPress={pickImage}>
                <View style={[styles.iconBox, { backgroundColor: colors.surface, width: 40, height: 40 }]}><Folder color={colors.accent} size={20} /></View>
                <Text style={styles.imageOptionText}>Open Folder</Text>
             </TouchableOpacity>
             <Button title="CANCEL" variant="ghost" onPress={() => setShowImageOptions(false)} style={{ marginTop: 12 }} />
          </View>
        </TouchableOpacity>
      </Modal>

    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  headerBackground: { height: 180, overflow: 'hidden', position: 'relative' },
  glowOrb1: { position: 'absolute', width: 250, height: 250, borderRadius: 125, backgroundColor: colors.primary, opacity: 0.15, top: -80, left: -60 },
  glowOrb2: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: colors.accent, opacity: 0.1, top: 20, right: -40 },
  
  profileCard: { 
    marginTop: -80, marginHorizontal: 20, padding: 20,
    backgroundColor: colors.surface, borderRadius: 24, 
    borderWidth: 1, borderColor: colors.glassBorder, ...shadows.card 
  },
  empIdHeader: { textAlign: 'right', fontSize: 13, color: colors.textMuted, fontWeight: '700', letterSpacing: 0.5, marginBottom: 8 },
  headerFlexRow: { flexDirection: 'row', alignItems: 'flex-start' },
  avatarContainer: { position: 'relative', marginRight: 16 },
  avatar: { width: 90, height: 90, borderRadius: 45, borderWidth: 3, borderColor: colors.surface },
  avatarPlaceholder: { 
    width: 90, height: 90, borderRadius: 45, backgroundColor: colors.surfaceLight, 
    justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: colors.surface 
  },
  initials: { fontSize: 32, fontWeight: '800', color: colors.textPrimary },
  activeDot: { 
    position: 'absolute', right: 4, bottom: 8, width: 14, height: 14, 
    backgroundColor: '#16a34a', borderRadius: 7, borderWidth: 2, borderColor: colors.surface 
  },
  cameraBtn: { 
    position: 'absolute', left: -4, bottom: -4, backgroundColor: colors.primary, 
    width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center', ...shadows.glow,
    borderWidth: 2, borderColor: colors.surface
  },
  userInfoRight: { flex: 1, justifyContent: 'center' },
  nameRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  name: { fontSize: 20, fontWeight: '800', color: colors.textPrimary, flex: 1 },
  flagIcon: { fontSize: 20 },
  infoText: { fontSize: 13, color: colors.textMuted, marginBottom: 4, fontWeight: '600' },
  bottomInfoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  dateInfoText: { fontSize: 12, color: colors.textMuted },
  genderIcon: { fontSize: 24, color: '#6366f1', fontWeight: 'bold', marginTop: -8 },

  tabsContainer: { flexDirection: 'row', backgroundColor: colors.surface, marginHorizontal: 20, marginTop: 16, borderRadius: 16, padding: 4, borderWidth: 1, borderColor: colors.glassBorder, ...shadows.soft },
  tabBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 12 },
  tabBtnActive: { backgroundColor: 'rgba(124, 58, 237, 0.15)' },
  tabText: { fontSize: 12, fontWeight: '700', color: colors.textMuted },
  tabTextActive: { color: colors.primaryLight, fontWeight: '800' },

  section: { marginTop: 24, paddingHorizontal: 20 },
  sectionTitle: { fontSize: 13, fontWeight: '800', color: colors.primaryLight, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 14, marginLeft: 8 },
  card: { backgroundColor: colors.surface, borderRadius: 24, padding: 8, borderWidth: 1, borderColor: colors.glassBorder, ...shadows.soft },
  profileItem: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.02)' },
  iconBox: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.surfaceLight, justifyContent: 'center', alignItems: 'center', marginRight: 16, borderWidth: 1, borderColor: colors.glassBorder },
  itemContent: { flex: 1 },
  itemLabel: { fontSize: 12, color: colors.textMuted, marginBottom: 4, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  itemValue: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
  logoutBtn: { borderColor: colors.danger, borderWidth: 1, height: 56, backgroundColor: 'rgba(239, 68, 68, 0.05)' },

  // Edit Mode Styles
  editContainer: { paddingHorizontal: 20, marginTop: 24 },
  editHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, backgroundColor: colors.surface, padding: 20, borderRadius: 24, borderWidth: 1, borderColor: colors.glassBorder, ...shadows.soft },
  editTitle: { fontSize: 18, color: colors.textPrimary, fontWeight: '800', letterSpacing: 1 },
  closeEditBtn: { padding: 4, backgroundColor: colors.surfaceLight, borderRadius: 12 },
  editSection: { backgroundColor: colors.surface, borderRadius: 32, padding: 24, marginBottom: 24, borderWidth: 1, borderColor: colors.glassBorder, ...shadows.glow },
  editSectionTitle: { fontSize: 15, fontWeight: '800', color: colors.primaryLight, marginBottom: 24, textTransform: 'uppercase', letterSpacing: 1.5 },
  editActions: { flexDirection: 'row', marginTop: 8, marginBottom: 40 },
  
  dateFieldLabel: { fontSize: 13, color: colors.textMuted, marginBottom: 8, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  dateFieldInput: { height: 56, backgroundColor: colors.surfaceLight, borderRadius: 16, justifyContent: 'center', paddingHorizontal: 16, borderWidth: 1, borderColor: colors.glassBorder },
  dateFieldText: { color: colors.textPrimary, fontSize: 15, fontWeight: '600' },

  // Image Selection Modal
  modalOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'center', alignItems: 'center' },
  imageOptionsContent: { backgroundColor: colors.surfaceLight, width: '85%', borderRadius: 24, padding: 24, borderWidth: 1, borderColor: colors.glassBorder, ...shadows.glow },
  imageOptionsTitle: { fontSize: 16, fontWeight: '800', color: colors.textPrimary, marginBottom: 20, textAlign: 'center', letterSpacing: 1 },
  imageOptionBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, padding: 12, borderRadius: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.glassBorder, ...shadows.soft },
  imageOptionText: { fontSize: 15, fontWeight: '700', color: colors.textPrimary, marginLeft: 16 }
});

export default ProfileScreen;
