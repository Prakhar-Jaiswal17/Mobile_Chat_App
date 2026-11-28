import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Avatar from '../components/Avatar';
import ScreenHeader from '../components/ScreenHeader';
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

export default function ContactsScreen({ chats, onOpenChat }) {
  const colors = useTheme();
  const styles = makeStyles(colors);
  const [query, setQuery] = useState('');
  const contacts = useMemo(() => chats
    .filter((chat) => chat.handle !== 'group')
    .filter((chat) => `${chat.name} ${chat.handle}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name)), [chats, query]);
  const activeCount = chats.filter((chat) => chat.online && chat.handle !== 'group').length;

  return (
    <View style={styles.screen}>
      <ScreenHeader eyebrow={`${contacts.length} PEOPLE`} title="Contacts" />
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
    </View>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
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
});
