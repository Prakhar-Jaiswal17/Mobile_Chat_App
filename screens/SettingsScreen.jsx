import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import ScreenHeader from '../components/ScreenHeader';
import { colors } from '../theme';

const preferenceRows = [
  { key: 'notifications', title: 'Notifications', detail: 'Get alerts for new messages' },
  { key: 'messagePreview', title: 'Message previews', detail: 'Show message text in notifications' },
  { key: 'sounds', title: 'Message sounds', detail: 'Play a sound when a message arrives' },
];

function SettingRow({ title, detail, value, onValueChange }) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingCopy}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingDetail}>{detail}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#DDE2DC', true: '#A8C1AE' }}
        thumbColor={value ? colors.green : '#FFFFFF'}
      />
    </View>
  );
}

export default function SettingsScreen({ preferences, onToggle }) {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <ScreenHeader eyebrow="MAKE IT YOURS" title="Settings" />
      <View style={styles.profileCard}>
        <View style={styles.profileAvatar}><Text style={styles.profileInitials}>Y</Text></View>
        <View style={styles.profileInfo}>
          <Text style={styles.profileName}>Your profile</Text>
          <Text style={styles.profileDetail}>Manage your name and status</Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </View>

      <Text style={styles.groupTitle}>PREFERENCES</Text>
      <View style={styles.settingsCard}>
        {preferenceRows.map((row, index) => (
          <View key={row.key} style={index < preferenceRows.length - 1 && styles.divider}>
            <SettingRow title={row.title} detail={row.detail} value={preferences[row.key]} onValueChange={() => onToggle(row.key)} />
          </View>
        ))}
      </View>

      <Text style={styles.groupTitle}>ACCOUNT</Text>
      <View style={styles.settingsCard}>
        <TouchableOpacity style={styles.linkRow}>
          <Text style={styles.linkText}>Privacy and safety</Text><Text style={styles.chevron}>›</Text>
        </TouchableOpacity>
        <View style={styles.divider} />
        <TouchableOpacity style={styles.linkRow}>
          <Text style={styles.linkText}>Help and support</Text><Text style={styles.chevron}>›</Text>
        </TouchableOpacity>
        <View style={styles.divider} />
        <View style={styles.versionRow}><Text style={styles.linkText}>App version</Text><Text style={styles.versionText}>1.0.0</Text></View>
      </View>
      <Text style={styles.footer}>ChatApp · Made for good conversations</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 28 },
  profileCard: { marginHorizontal: 24, backgroundColor: colors.surface, borderRadius: 18, padding: 15, flexDirection: 'row', alignItems: 'center' },
  profileAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#DCE9DD', alignItems: 'center', justifyContent: 'center' },
  profileInitials: { color: colors.green, fontSize: 20, fontWeight: '700' },
  profileInfo: { flex: 1, marginLeft: 12 },
  profileName: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  profileDetail: { color: colors.muted, fontSize: 11, marginTop: 4 },
  chevron: { color: '#A1AAA1', fontSize: 25, lineHeight: 27 },
  groupTitle: { color: '#959E96', fontSize: 10, fontWeight: '800', letterSpacing: 1.2, marginHorizontal: 26, marginTop: 24, marginBottom: 9 },
  settingsCard: { marginHorizontal: 24, borderRadius: 18, backgroundColor: colors.surface, paddingHorizontal: 15 },
  settingRow: { minHeight: 67, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  settingCopy: { flex: 1 },
  settingTitle: { color: colors.ink, fontSize: 13, fontWeight: '600' },
  settingDetail: { color: colors.muted, fontSize: 10, marginTop: 4 },
  divider: { borderBottomWidth: 1, borderColor: colors.line },
  linkRow: { minHeight: 51, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  linkText: { color: colors.ink, fontSize: 12, fontWeight: '600' },
  versionRow: { minHeight: 51, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  versionText: { color: colors.muted, fontSize: 11 },
  footer: { color: '#A1A8A1', fontSize: 10, textAlign: 'center', marginTop: 25 },
});
