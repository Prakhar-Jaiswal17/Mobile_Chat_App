import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Avatar from '../components/Avatar';
import ChatRow from '../components/ChatRow';
import ScreenHeader from '../components/ScreenHeader';
import { colors } from '../theme';

const today = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase();

export default function HomeScreen({ chats, onOpenChat, onNavigate }) {
  const online = chats.filter((chat) => chat.online && chat.handle !== 'group');
  const unread = chats.reduce((total, chat) => total + chat.unread, 0);
  const recentChats = [...chats].sort((a, b) => Number(b.pinned) - Number(a.pinned)).slice(0, 3);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <ScreenHeader eyebrow={today} title="Home" action="＋" onAction={() => onNavigate('contacts')} />

      <View style={styles.welcomeCard}>
        <View style={styles.welcomeCopy}>
          <Text style={styles.welcomeEyebrow}>YOUR SPACE</Text>
          <Text style={styles.welcomeTitle}>Good conversations start here.</Text>
          <Text style={styles.welcomeBody}>Catch up with your people and pick up where you left off.</Text>
          <TouchableOpacity onPress={() => onNavigate('chats')} style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>Open messages  ›</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.welcomeArt}>✳</Text>
      </View>

      <View style={styles.statsRow}>
        <TouchableOpacity onPress={() => onNavigate('chats')} style={styles.statCard}>
          <Text style={styles.statNumber}>{chats.length}</Text>
          <Text style={styles.statLabel}>Conversations</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => onNavigate('contacts')} style={styles.statCard}>
          <Text style={styles.statNumber}>{online.length}</Text>
          <Text style={styles.statLabel}>Online now</Text>
        </TouchableOpacity>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{unread}</Text>
          <Text style={styles.statLabel}>Unread</Text>
        </View>
      </View>

      <View style={styles.sectionTitleRow}>
        <Text style={styles.sectionTitle}>Online now</Text>
        <TouchableOpacity onPress={() => onNavigate('contacts')}><Text style={styles.seeAll}>See contacts  ›</Text></TouchableOpacity>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.onlineList}>
        {online.map((person) => (
          <TouchableOpacity key={person.id} onPress={() => onOpenChat(person)} style={styles.person}>
            <View style={styles.avatarRing}><Avatar person={person} size={54} online /></View>
            <Text style={styles.personName} numberOfLines={1}>{person.name.split(' ')[0]}</Text>
          </TouchableOpacity>
        ))}
        {online.length === 0 && <Text style={styles.emptyText}>No one is online right now.</Text>}
      </ScrollView>

      <View style={[styles.sectionTitleRow, styles.recentTitle]}>
        <Text style={styles.sectionTitle}>Recent conversations</Text>
        <TouchableOpacity onPress={() => onNavigate('chats')}><Text style={styles.seeAll}>View all  ›</Text></TouchableOpacity>
      </View>
      <View style={styles.recentList}>
        {recentChats.map((chat) => <ChatRow key={chat.id} chat={chat} onPress={() => onOpenChat(chat)} />)}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingBottom: 20 },
  welcomeCard: { marginHorizontal: 24, borderRadius: 24, backgroundColor: '#E8F0E9', padding: 22, minHeight: 206, overflow: 'hidden', flexDirection: 'row' },
  welcomeCopy: { flex: 1, zIndex: 1 },
  welcomeEyebrow: { color: colors.green, fontSize: 9, fontWeight: '800', letterSpacing: 1.4, marginBottom: 9 },
  welcomeTitle: { color: colors.ink, fontSize: 21, fontWeight: '700', lineHeight: 26, maxWidth: 245 },
  welcomeBody: { color: '#69756B', fontSize: 12, lineHeight: 18, marginTop: 7, maxWidth: 245 },
  primaryButton: { alignSelf: 'flex-start', backgroundColor: colors.green, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 9, marginTop: 15 },
  primaryButtonText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  welcomeArt: { position: 'absolute', right: 8, bottom: -41, color: 'rgba(82,123,100,0.11)', fontSize: 170, lineHeight: 180 },
  statsRow: { marginHorizontal: 24, marginTop: 14, flexDirection: 'row', gap: 9 },
  statCard: { flex: 1, backgroundColor: colors.surface, borderRadius: 16, padding: 13, minHeight: 75, justifyContent: 'center' },
  statNumber: { color: colors.ink, fontSize: 20, fontWeight: '700' },
  statLabel: { color: colors.muted, fontSize: 10, marginTop: 3 },
  sectionTitleRow: { marginHorizontal: 24, marginTop: 25, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  seeAll: { color: colors.green, fontSize: 11, fontWeight: '600' },
  onlineList: { paddingHorizontal: 20, paddingTop: 13, gap: 16 },
  person: { width: 64, alignItems: 'center' },
  avatarRing: { padding: 3, borderRadius: 32, borderWidth: 1.5, borderColor: '#91AA98' },
  personName: { color: '#646D65', fontSize: 11, marginTop: 7, fontWeight: '500' },
  recentTitle: { marginTop: 24 },
  recentList: { paddingHorizontal: 24, paddingTop: 4 },
  emptyText: { color: colors.muted, fontSize: 12, paddingHorizontal: 8 },
});
