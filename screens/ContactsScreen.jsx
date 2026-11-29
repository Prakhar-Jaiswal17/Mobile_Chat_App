import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import Avatar from '../components/Avatar';
import ScreenHeader from '../components/ScreenHeader';
import ThemedDialog from '../components/ThemedDialog';
import { useTheme } from '../theme';

function ContactRow({ contact, onPress }) {
  const colors = useTheme();
  const styles = makeStyles(colors);
  return (
    <View style={styles.contactRow}>
      <Avatar person={contact} size={52} online={contact.online} />
      <View style={styles.contactInfo}>
        <Text style={styles.contactName}>{contact.name}</Text>
        <Text style={styles.contactStatus}>{contact.online ? 'Active now' : contact.lastSeen}</Text>
      </View>
      <TouchableOpacity onPress={onPress} style={styles.messageButton} accessibilityRole="button" accessibilityLabel={`Message ${contact.name}`}>
        <Text style={styles.messageButtonText}>Message</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function ContactsScreen({ chats, profile, onAddContact, onOpenChat, scanning, onScanningChange }) {
  const colors = useTheme();
  const styles = makeStyles(colors);
  const [query, setQuery] = useState('');
  const [dialog, setDialog] = useState(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [scanHandled, setScanHandled] = useState(false);
  const contacts = useMemo(() => chats
    .filter((chat) => chat.handle !== 'group')
    .filter((chat) => `${chat.name} ${chat.handle}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name)), [chats, query]);
  const activeCount = chats.filter((chat) => chat.online && chat.handle !== 'group').length;

  const beginScanning = async () => {
    setScanHandled(false);
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        setDialog({ title: 'Camera access needed', message: 'Allow camera access in your device settings, then scan a personal contact QR.', icon: '⌕' });
        return;
      }
    }
    onScanningChange(true);
  };

  const closeScanner = () => {
    onScanningChange(false);
  };

  const handleQrScan = async ({ data }) => {
    if (scanHandled) return;
    setScanHandled(true);
    try {
      const person = JSON.parse(data);
      const username = typeof person.username === 'string' ? person.username.replace(/^@/, '').trim().toLowerCase() : '';
      const name = typeof person.name === 'string' ? person.name.trim() : '';
      if (person.type !== 'chatapp-contact' || !/^[a-z0-9._]{3,20}$/.test(username) || !name) {
        throw new Error('This QR code is not a ChatApp contact code.');
      }
      if (username === profile.username.toLowerCase()) {
        closeScanner();
        setDialog({ title: 'That’s your QR code', message: 'Scan someone else’s personal code to add them.', icon: '↻' });
      } else {
        const avatarColor = typeof person.avatarColor === 'string' && /^#[0-9a-f]{6}$/i.test(person.avatarColor)
          ? person.avatarColor
          : '#D9B8A8';
        const result = await onAddContact({ username, name, avatarColor });
        closeScanner();
        if (!result.added) {
          setDialog({
            title: result.synced ? 'Already in contacts' : 'Couldn’t sync contact',
            message: result.synced
              ? `@${username} is already in your contacts. They can see you there, too.`
              : `${result.error || 'The contact is already saved on this device.'} Start the server and try scanning again to sync both ways.`,
            icon: result.synced ? '✓' : '!',
          });
        } else if (result.synced) {
          setDialog({ title: 'You’re connected', message: `${name} was added to your contacts. They can now see you in theirs, too.`, icon: '✓' });
        } else {
          setDialog({ title: 'Saved on this device', message: `${name} was added locally, but mutual contact sync failed. Check the server URL and try again. ${result.error || ''}`.trim(), icon: '!' });
        }
      }
    } catch (error) {
      closeScanner();
      setDialog({ title: 'QR code not recognized', message: error.message || 'Try scanning a ChatApp personal QR code.', icon: '!' });
    }
  };

  if (scanning) {
    return (
      <View style={styles.scannerScreen}>
        <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={scanHandled ? undefined : handleQrScan} />
        <View style={styles.scannerHeader}>
          <TouchableOpacity onPress={closeScanner} style={styles.scannerBack} accessibilityRole="button" accessibilityLabel="Close QR scanner">
            <Text style={styles.scannerBackText}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.scannerTitle}>Scan a contact QR</Text>
          <View style={styles.scannerSpacer} />
        </View>
        <View pointerEvents="none" style={styles.scanTargetWrap}>
          <View style={styles.scanTarget} />
          <Text style={styles.scanHint}>Place the QR code inside the frame</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScreenHeader eyebrow={`${contacts.length} PEOPLE`} title="Contacts" />
      <TouchableOpacity onPress={beginScanning} style={styles.addButton} accessibilityRole="button" accessibilityLabel="Add contact by scanning QR code">
        <Text style={styles.addButtonIcon}>＋</Text>
        <View style={styles.addButtonCopy}>
          <Text style={styles.addButtonTitle}>Add a new contact</Text>
          <Text style={styles.addButtonHint}>Scan their personal QR code</Text>
        </View>
        <Text style={styles.addButtonArrow}>›</Text>
      </TouchableOpacity>
      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput value={query} onChangeText={setQuery} placeholder="Search contacts" placeholderTextColor={colors.inputPlaceholder} style={styles.searchInput} />
      </View>
      <View style={styles.summaryCard}>
        <View style={styles.summaryDot} />
        <Text style={styles.summaryText}>{activeCount} {activeCount === 1 ? 'person' : 'people'} online now</Text>
      </View>
      <FlatList
        data={contacts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ContactRow contact={item} onPress={() => onOpenChat(item)} />}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={<Text style={styles.emptyText}>No contacts match your search.</Text>}
      />
      <ThemedDialog visible={Boolean(dialog)} {...(dialog || {})} onClose={() => setDialog(null)} />
    </View>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  addButton: { minHeight: 65, marginHorizontal: 24, marginTop: 4, marginBottom: 14, paddingHorizontal: 14, borderRadius: 16, backgroundColor: colors.green, flexDirection: 'row', alignItems: 'center' },
  addButtonIcon: { color: colors.white, fontSize: 24, fontWeight: '400', marginRight: 12 },
  addButtonCopy: { flex: 1 },
  addButtonTitle: { color: colors.white, fontSize: 13, fontWeight: '700' },
  addButtonHint: { color: 'rgba(255,255,255,0.78)', fontSize: 10, marginTop: 4 },
  addButtonArrow: { color: colors.white, fontSize: 25, marginLeft: 8 },
  searchBox: { marginHorizontal: 24, height: 50, borderRadius: 15, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 },
  searchIcon: { fontSize: 22, color: colors.muted, marginRight: 10 },
  searchInput: { flex: 1, fontSize: 14, color: colors.ink, paddingVertical: 0 },
  summaryCard: { marginHorizontal: 24, marginTop: 18, marginBottom: 8, backgroundColor: colors.greenSoft, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center' },
  summaryDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.online, marginRight: 9 },
  summaryText: { color: colors.green, fontSize: 12, fontWeight: '600' },
  list: { paddingHorizontal: 24, paddingTop: 4, paddingBottom: 112, flexGrow: 1 },
  contactRow: { minHeight: 76, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: colors.line, gap: 12 },
  contactInfo: { flex: 1 },
  contactName: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  contactStatus: { color: colors.muted, fontSize: 11, marginTop: 4 },
  messageButton: { backgroundColor: colors.surface, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 11 },
  messageButtonText: { color: colors.green, fontSize: 11, fontWeight: '700' },
  emptyText: { color: colors.muted, textAlign: 'center', marginTop: 28 },
  scannerScreen: { flex: 1, backgroundColor: '#101713' },
  scannerHeader: { paddingHorizontal: 20, paddingTop: 12, height: 66, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  scannerBack: { width: 42, height: 42, alignItems: 'flex-start', justifyContent: 'center' },
  scannerBackText: { color: '#FFFFFF', fontSize: 38, lineHeight: 42, marginTop: -4 },
  scannerTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  scannerSpacer: { width: 42 },
  scanTargetWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scanTarget: { width: 250, height: 250, borderRadius: 24, borderWidth: 3, borderColor: '#FFFFFF' },
  scanHint: { color: '#FFFFFF', fontSize: 13, fontWeight: '600', marginTop: 24 },
});
