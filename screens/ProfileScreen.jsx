import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import QRCode from '../components/QRCode';
import { useTheme } from '../theme';

function DetailRow({ label, value }) {
  const colors = useTheme();
  const styles = makeStyles(colors);
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

export default function ProfileScreen({ profile, onChange, onBack }) {
  const colors = useTheme();
  const styles = makeStyles(colors);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(profile);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const initials = profile.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();

  const save = async () => {
    setSaving(true);
    setSaveError('');
    try {
      await onChange({ ...draft, name: draft.name.trim() || profile.name, username: draft.username.replace(/^@/, '').trim() || profile.username });
      setEditing(false);
    } catch (error) {
      setSaveError(error.message || 'Your profile could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const cancel = () => {
    setDraft(profile);
    setEditing(false);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton} accessibilityRole="button" accessibilityLabel="Back to settings">
          <Text style={styles.backArrow}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.profileHero}>
        <View style={[styles.avatar, { backgroundColor: profile.avatarColor }]}>
          <Text style={styles.avatarInitials}>{initials}</Text>
          <View style={styles.onlineDot} />
        </View>
        <Text style={styles.name}>{profile.name}</Text>
        <Text style={styles.username}>@{profile.username}</Text>
        <Text style={styles.bio}>{profile.bio}</Text>
        <View style={styles.locationPill}><Text style={styles.locationIcon}>⌖</Text><Text style={styles.location}>{profile.location}</Text></View>
      </View>

      <View style={styles.actionRow}>
        {!editing ? (
          <TouchableOpacity onPress={() => setEditing(true)} style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>Edit profile</Text>
          </TouchableOpacity>
        ) : (
          <>
            <TouchableOpacity onPress={cancel} style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>Cancel</Text></TouchableOpacity>
            <TouchableOpacity onPress={save} disabled={saving} style={styles.primaryButton}><Text style={styles.primaryButtonText}>{saving ? 'Saving…' : 'Save changes'}</Text></TouchableOpacity>
          </>
        )}
      </View>
      {saveError ? <Text accessibilityRole="alert" style={styles.saveError}>{saveError}</Text> : null}

      <View style={styles.qrCard}>
        <Text style={styles.sectionLabel}>YOUR PERSONAL QR</Text>
        <View style={styles.qrFrame}>
          <QRCode value={JSON.stringify({ type: 'chatapp-contact', username: profile.username, name: profile.name, avatarColor: profile.avatarColor })} size={176} />
        </View>
        <Text style={styles.qrCaption}>Let someone scan this code to add you to their contacts.</Text>
        <Text style={styles.qrUsername}>@{profile.username}</Text>
      </View>

      <Text style={styles.sectionLabel}>ABOUT YOU</Text>
      <View style={styles.detailsCard}>
        {editing ? (
          <>
            <EditableField label="Display name" value={draft.name} onChangeText={(name) => setDraft((current) => ({ ...current, name }))} />
            <EditableField label="Username" value={draft.username} onChangeText={(username) => setDraft((current) => ({ ...current, username }))} prefix="@" />
            <EditableField label="Bio" value={draft.bio} onChangeText={(bio) => setDraft((current) => ({ ...current, bio }))} multiline />
            <EditableField label="Location" value={draft.location} onChangeText={(location) => setDraft((current) => ({ ...current, location }))} last />
          </>
        ) : (
          <>
            <DetailRow label="Display name" value={profile.name} />
            <DetailRow label="Username" value={`@${profile.username}`} />
            <DetailRow label="Bio" value={profile.bio} />
            <DetailRow label="Location" value={profile.location} last />
          </>
        )}
      </View>

      <Text style={styles.sectionLabel}>ACCOUNT</Text>
      <View style={styles.detailsCard}>
        <DetailRow label="Email address" value={profile.email} last />
      </View>
      <Text style={styles.helperText}>Your profile syncs securely with your account.</Text>
    </ScrollView>
  );
}

function EditableField({ label, value, onChangeText, prefix, multiline = false, last = false }) {
  const colors = useTheme();
  const styles = makeStyles(colors);
  return (
    <View style={[styles.editField, !last && styles.divider]}>
      <Text style={styles.detailLabel}>{label}</Text>
      <View style={styles.inputLine}>
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          style={[styles.input, multiline && styles.multilineInput]}
          placeholder={`Enter ${label.toLowerCase()}`}
          placeholderTextColor={colors.inputPlaceholder}
          multiline={multiline}
          maxLength={multiline ? 140 : 48}
        />
      </View>
    </View>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 32 },
  header: { height: 68, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center' },
  backButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  backArrow: { color: colors.ink, fontSize: 38, lineHeight: 42, marginTop: -4 },
  headerTitle: { flex: 1, textAlign: 'center', color: colors.ink, fontSize: 16, fontWeight: '700' },
  headerSpacer: { width: 42 },
  profileHero: { alignItems: 'center', paddingTop: 18, paddingHorizontal: 28 },
  avatar: { width: 104, height: 104, borderRadius: 52, alignItems: 'center', justifyContent: 'center', borderWidth: 5, borderColor: colors.surface, elevation: 2 },
  avatarInitials: { color: 'rgba(43,52,44,0.72)', fontSize: 31, fontWeight: '700' },
  onlineDot: { position: 'absolute', width: 17, height: 17, borderRadius: 9, right: 0, bottom: 5, backgroundColor: colors.online, borderWidth: 3, borderColor: colors.background },
  name: { color: colors.ink, fontSize: 22, fontWeight: '700', marginTop: 14 },
  username: { color: colors.green, fontSize: 13, fontWeight: '600', marginTop: 4 },
  bio: { color: colors.mutedStrong, textAlign: 'center', fontSize: 12, lineHeight: 18, marginTop: 12, maxWidth: 300 },
  locationPill: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surfaceAlt, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, marginTop: 12 },
  locationIcon: { color: colors.green, fontSize: 15, marginRight: 5 },
  location: { color: colors.mutedStrong, fontSize: 10, fontWeight: '600' },
  actionRow: { marginTop: 19, flexDirection: 'row', justifyContent: 'center', gap: 9 },
  qrCard: { marginHorizontal: 24, marginTop: 24, backgroundColor: colors.surface, borderRadius: 20, alignItems: 'center', paddingHorizontal: 18, paddingTop: 18, paddingBottom: 16 },
  qrFrame: { padding: 9, backgroundColor: colors.white, borderRadius: 16, marginTop: 3 },
  qrCaption: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 12 },
  qrUsername: { color: colors.green, fontSize: 12, fontWeight: '700', marginTop: 6 },
  primaryButton: { backgroundColor: colors.green, borderRadius: 12, minWidth: 128, alignItems: 'center', paddingHorizontal: 16, paddingVertical: 11 },
  primaryButtonText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  secondaryButton: { backgroundColor: colors.surface, borderRadius: 12, minWidth: 90, alignItems: 'center', paddingHorizontal: 16, paddingVertical: 11 },
  secondaryButtonText: { color: colors.ink, fontSize: 12, fontWeight: '600' },
  sectionLabel: { color: colors.mutedSoft, fontSize: 10, fontWeight: '800', letterSpacing: 1.2, marginHorizontal: 26, marginTop: 26, marginBottom: 9 },
  detailsCard: { marginHorizontal: 24, backgroundColor: colors.surface, borderRadius: 17, paddingHorizontal: 15 },
  detailRow: { paddingVertical: 13, gap: 5 },
  detailLabel: { color: colors.muted, fontSize: 10, fontWeight: '600' },
  detailValue: { color: colors.ink, fontSize: 12, lineHeight: 18, fontWeight: '500' },
  divider: { borderBottomWidth: 1, borderColor: colors.line },
  editField: { paddingVertical: 11 },
  inputLine: { flexDirection: 'row', alignItems: 'center', marginTop: 5 },
  prefix: { color: colors.muted, fontSize: 13 },
  input: { flex: 1, color: colors.ink, fontSize: 12, paddingVertical: 3 },
  multilineInput: { minHeight: 48, textAlignVertical: 'top' },
  helperText: { textAlign: 'center', color: colors.mutedSoft, fontSize: 10, marginTop: 16, paddingHorizontal: 24 },
  saveError: { color: '#C45C4A', fontSize: 12, textAlign: 'center', marginTop: 10, marginHorizontal: 28 },
});
