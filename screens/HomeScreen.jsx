import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Avatar from '../components/Avatar';
import ChatRow from '../components/ChatRow';
import ScreenHeader from '../components/ScreenHeader';
import { useTheme } from '../theme';

const today = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase();

export default function HomeScreen({ chats, profile, onOpenChat, onNavigate, onOpenProfile }) {
  const colors = useTheme();
  const styles = makeStyles(colors);
  const online = chats.filter((chat) => chat.online && chat.handle !== 'group');
  const unread = chats.reduce((total, chat) => total + chat.unread, 0);
  const recentChats = [...chats].sort((a, b) => Number(b.pinned) - Number(a.pinned)).slice(0, 3);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const firstName = profile.name.trim().split(' ')[0] || 'there';

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <ScreenHeader eyebrow={today} title="Home" action="☺" actionLabel={`Open ${profile.name}'s profile`} onAction={onOpenProfile} />

      <View style={styles.welcomeCard}>
        <View style={styles.welcomeCopy}>
          <Text style={styles.welcomeEyebrow}>YOUR SPACE</Text>
          <Text style={styles.welcomeTitle}>{greeting}, {firstName}.</Text>
          <Text style={styles.welcomeBody}>{unread > 0 ? `You have ${unread} unread messages. ` : ''}Catch up with your people and pick up where you left off.</Text>
          <TouchableOpacity onPress={() => onNavigate('chats')} style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>Open messages  ›</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.welcomeArtwork}>
          <View style={styles.artworkOrb} />
          <Text style={styles.welcomeArt}>✳</Text>
        </View>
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

const makeStyles = (colors) => StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingBottom: 112 },
  welcomeCard: { marginHorizontal: 22, borderRadius: 24, backgroundColor: colors.greenSoft, padding: 20, minHeight: 214, overflow: 'hidden', flexDirection: 'row', alignItems: 'center' },
  welcomeCopy: { flex: 1, paddingRight: 10, zIndex: 1 },
  welcomeEyebrow: { color: colors.green, fontSize: 9, fontWeight: '800', letterSpacing: 1.4, marginBottom: 9 },
  welcomeTitle: { color: colors.ink, fontSize: 20, fontWeight: '700', lineHeight: 26, maxWidth: 235 },
  welcomeBody: { color: colors.mutedStrong, fontSize: 12, lineHeight: 18, marginTop: 7, maxWidth: 225 },
  primaryButton: { alignSelf: 'flex-start', backgroundColor: colors.green, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 9, marginTop: 15 },
  primaryButtonText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  welcomeArtwork: { width: 76, height: 112, alignItems: 'center', justifyContent: 'center', marginLeft: 2 },
  artworkOrb: { position: 'absolute', width: 70, height: 70, borderRadius: 35, backgroundColor: colors.surface, opacity: 0.72 },
  welcomeArt: { color: colors.green, fontSize: 54, lineHeight: 64, opacity: 0.85 },
  statsRow: { marginHorizontal: 22, marginTop: 14, flexDirection: 'row', gap: 9 },
  statCard: { flex: 1, backgroundColor: colors.surface, borderRadius: 16, padding: 13, minHeight: 75, justifyContent: 'center' },
  statNumber: { color: colors.ink, fontSize: 20, fontWeight: '700' },
  statLabel: { color: colors.muted, fontSize: 10, marginTop: 3 },
  sectionTitleRow: { marginHorizontal: 24, marginTop: 25, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { color: colors.ink, fontSize: 16, fontWeight: '700' },
  seeAll: { color: colors.green, fontSize: 11, fontWeight: '600' },
  onlineList: { paddingHorizontal: 20, paddingTop: 13, gap: 16 },
  person: { width: 64, alignItems: 'center' },
  avatarRing: { padding: 3, borderRadius: 32, borderWidth: 1.5, borderColor: colors.border },
  personName: { color: colors.mutedStrong, fontSize: 11, marginTop: 7, fontWeight: '500' },
  recentTitle: { marginTop: 24 },
  recentList: { paddingHorizontal: 24, paddingTop: 4 },
  emptyText: { color: colors.muted, fontSize: 12, paddingHorizontal: 8 },
});
