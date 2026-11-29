import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import Constants from 'expo-constants';
import ScreenHeader from '../components/ScreenHeader';
import ThemedDialog from '../components/ThemedDialog';
import { useTheme } from '../theme';

const preferenceRows = [
  { key: 'notifications', title: 'Push notifications', detail: 'Alerts for new messages' },
  { key: 'messagePreview', title: 'Message previews', detail: 'Show message text in alerts' },
  { key: 'sounds', title: 'Message sounds', detail: 'Play a sound when a message arrives' },
];

function SettingRow({ title, detail, value, onValueChange }) {
  const colors = useTheme();
  const styles = makeStyles(colors);
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingCopy}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingDetail}>{detail}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.switchOff, true: colors.switchOnTrack }}
        thumbColor={value ? colors.green : colors.white}
        accessibilityLabel={title}
      />
    </View>
  );
}

function AccountRow({ title, detail, onPress, last = false }) {
  const colors = useTheme();
  const styles = makeStyles(colors);
  return (
    <TouchableOpacity onPress={onPress} style={[styles.accountRow, !last && styles.divider]} activeOpacity={0.7}>
      <View style={styles.accountCopy}>
        <Text style={styles.accountTitle}>{title}</Text>
        {detail ? <Text style={styles.accountDetail}>{detail}</Text> : null}
      </View>
      <Text style={styles.chevron}>›</Text>
    </TouchableOpacity>
  );
}

export default function SettingsScreen({ profile, preferences, themeMode, onToggle, onToggleTheme, onOpenProfile, onSignOut }) {
  const colors = useTheme();
  const styles = makeStyles(colors);
  const [dialog, setDialog] = useState(null);
  const showInfo = (title, message) => setDialog({ title, message, icon: '✳' });
  const initials = profile.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  const appVersion = Constants.expoConfig?.version || '1.0.1';

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <ScreenHeader eyebrow="MAKE IT YOURS" title="Settings" />

      <TouchableOpacity onPress={onOpenProfile} style={styles.profileCard} activeOpacity={0.75}>
        <View style={[styles.profileAvatar, { backgroundColor: profile.avatarColor }]}><Text style={styles.profileInitials}>{initials}</Text><View style={styles.profileOnline} /></View>
        <View style={styles.profileInfo}>
          <Text style={styles.profileName}>{profile.name}</Text>
          <Text style={styles.profileDetail}>View and edit your profile</Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </TouchableOpacity>

      <Text style={styles.groupTitle}>APPEARANCE</Text>
      <View style={styles.settingsCard}>
        <SettingRow
          title="Dark mode"
          detail="Use a darker theme across the app"
          value={themeMode === 'dark'}
          onValueChange={onToggleTheme}
        />
      </View>

      <Text style={styles.groupTitle}>NOTIFICATIONS</Text>
      <View style={styles.settingsCard}>
        {preferenceRows.map((row, index) => (
          <View key={row.key} style={index < preferenceRows.length - 1 && styles.divider}>
            <SettingRow title={row.title} detail={row.detail} value={preferences[row.key]} onValueChange={() => onToggle(row.key)} />
          </View>
        ))}
      </View>

      <Text style={styles.groupTitle}>ACCOUNT</Text>
      <View style={styles.settingsCard}>
        <AccountRow title="Privacy and safety" detail="Choose who can reach you" onPress={() => showInfo('Privacy and safety', 'Privacy controls will be available here.')} />
        <AccountRow title="Blocked contacts" detail="Manage people you have blocked" onPress={() => showInfo('Blocked contacts', 'You have no blocked contacts.')} />
        <AccountRow title="Sign out" detail={`Signed in as ${profile.email}`} onPress={onSignOut} last />
      </View>

      <Text style={styles.groupTitle}>SUPPORT</Text>
      <View style={styles.settingsCard}>
        <AccountRow title="Help and support" onPress={() => showInfo('Help and support', 'Thanks for using ChatApp. Support links can be added here.')} />
        <View style={styles.versionRow}>
          <View style={styles.accountCopy}>
            <Text style={styles.accountTitle}>App version</Text>
            <Text style={styles.accountDetail}>ChatApp for mobile</Text>
          </View>
          <Text style={styles.versionText}>{appVersion}</Text>
        </View>
      </View>
      <Text style={styles.footer}>ChatApp · Made for good conversations</Text>
      <ThemedDialog visible={Boolean(dialog)} {...(dialog || {})} onClose={() => setDialog(null)} />
    </ScrollView>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 112 },
  profileCard: { marginHorizontal: 24, backgroundColor: colors.surface, borderRadius: 18, padding: 15, flexDirection: 'row', alignItems: 'center' },
  profileAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' },
  profileInitials: { color: colors.green, fontSize: 16, fontWeight: '700' },
  profileOnline: { position: 'absolute', width: 11, height: 11, right: 0, bottom: 1, backgroundColor: colors.online, borderWidth: 2, borderColor: colors.surface, borderRadius: 6 },
  profileInfo: { flex: 1, marginLeft: 12 },
  profileName: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  profileDetail: { color: colors.muted, fontSize: 11, marginTop: 4 },
  groupTitle: { color: colors.mutedSoft, fontSize: 10, fontWeight: '800', letterSpacing: 1.2, marginHorizontal: 26, marginTop: 24, marginBottom: 9 },
  settingsCard: { marginHorizontal: 24, borderRadius: 18, backgroundColor: colors.surface, paddingHorizontal: 15 },
  settingRow: { minHeight: 67, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  settingCopy: { flex: 1 },
  settingTitle: { color: colors.ink, fontSize: 13, fontWeight: '600' },
  settingDetail: { color: colors.muted, fontSize: 10, marginTop: 4 },
  divider: { borderBottomWidth: 1, borderColor: colors.line },
  accountRow: { minHeight: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  accountCopy: { flex: 1 },
  accountTitle: { color: colors.ink, fontSize: 12, fontWeight: '600' },
  accountDetail: { color: colors.muted, fontSize: 10, marginTop: 4 },
  chevron: { color: colors.mutedSoft, fontSize: 25, lineHeight: 27 },
  versionRow: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  versionText: { color: colors.muted, fontSize: 11 },
  footer: { color: colors.mutedSoft, fontSize: 10, textAlign: 'center', marginTop: 25 },
});
