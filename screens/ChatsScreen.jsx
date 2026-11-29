import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Avatar from '../components/Avatar';
import ChatRow from '../components/ChatRow';
import ScreenHeader from '../components/ScreenHeader';
import { useTheme } from '../theme';

const filters = ['All', 'Unread', 'Groups'];

export default function ChatsScreen({ chats, onOpenChat, onNavigate }) {
  const colors = useTheme();
  const styles = makeStyles(colors);
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const online = chats.filter((chat) => chat.online);
  const unreadChats = chats.filter((chat) => chat.unread > 0).length;
  const filteredChats = useMemo(() => chats.filter((chat) => {
    const matchesFilter = filter === 'Unread' ? chat.unread > 0 : filter === 'Groups' ? chat.handle === 'group' : true;
    const matchesQuery = `${chat.name} ${chat.preview}`.toLowerCase().includes(query.toLowerCase());
    return matchesFilter && matchesQuery;
  }), [chats, filter, query]);
  const orderedChats = filter === 'All' && !query
    ? [...filteredChats].sort((a, b) => Number(b.pinned) - Number(a.pinned) || (b.lastMessageAt || 0) - (a.lastMessageAt || 0))
    : filteredChats;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Messages" action="＋" onAction={() => onNavigate('contacts')} />
      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput value={query} onChangeText={setQuery} placeholder="Search conversations" placeholderTextColor={colors.inputPlaceholder} style={styles.searchInput} />
      </View>
      <View style={[styles.sectionHeading, styles.onlineHeading]}>
        <Text style={styles.sectionTitle}>Online now</Text>
        <Text style={styles.onlineCount}>{online.length} active</Text>
      </View>
      <View style={styles.storyScroller}>
        <View style={styles.storyRow}>
          {online.map((chat) => (
            <TouchableOpacity key={chat.id} onPress={() => onOpenChat(chat)} style={styles.storyItem}>
              <View style={styles.storyRing}><Avatar person={chat} size={54} online /></View>
              <Text style={styles.storyName} numberOfLines={1}>{chat.name.split(' ')[0]}</Text>
            </TouchableOpacity>
          ))}
          {online.length === 0 && <Text style={styles.emptyText}>No one is online right now.</Text>}
        </View>
      </View>
      <View style={styles.inboxHeading}>
        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>All messages</Text>
          <View style={styles.countPill}><Text style={styles.countText}>{chats.length}</Text></View>
        </View>
      </View>
      <View style={styles.tabs}>
        {filters.map((name) => (
          <TouchableOpacity key={name} onPress={() => setFilter(name)} style={[styles.tab, filter === name && styles.tabActive]}>
            <Text style={[styles.tabText, filter === name && styles.tabTextActive]}>{name}{name === 'Unread' && unreadChats > 0 ? ` ${unreadChats}` : ''}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <FlatList
        style={styles.chatListViewport}
        data={orderedChats}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.chatList}
        renderItem={({ item }) => <ChatRow chat={item} onPress={() => onOpenChat(item)} />}
        ListEmptyComponent={<Text style={styles.emptyList}>No conversations found</Text>}
      />
    </View>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  searchBox: { marginHorizontal: 24, height: 50, borderRadius: 15, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 },
  searchIcon: { fontSize: 22, color: colors.muted, marginRight: 10 },
  searchInput: { flex: 1, fontSize: 14, color: colors.ink, paddingVertical: 0 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  onlineHeading: { marginHorizontal: 24, marginTop: 18, justifyContent: 'space-between' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.ink, letterSpacing: -0.2 },
  onlineCount: { color: colors.muted, fontSize: 11 },
  storyScroller: { height: 98, flexGrow: 0, flexShrink: 0, overflow: 'hidden' },
  storyRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 15, paddingTop: 8, alignItems: 'flex-start' },
  storyItem: { alignItems: 'center', width: 62 },
  storyRing: { padding: 3, borderRadius: 32, borderWidth: 1.5, borderColor: colors.border },
  storyName: { fontSize: 11, color: colors.mutedStrong, marginTop: 7, fontWeight: '500' },
  inboxHeading: { marginHorizontal: 24, marginTop: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  countPill: { backgroundColor: colors.badgeSurface, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 9 },
  countText: { fontSize: 10, color: colors.green, fontWeight: '700' },
  tabs: { flexDirection: 'row', marginHorizontal: 24, marginTop: 12, marginBottom: 4, gap: 8 },
  tab: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 12, flexDirection: 'row', gap: 6, alignItems: 'center' },
  tabActive: { backgroundColor: colors.greenSoft },
  tabText: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  tabTextActive: { color: colors.green },
  unreadDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#D28A72' },
  chatListViewport: { flex: 1 },
  chatList: { paddingHorizontal: 24, paddingTop: 3, paddingBottom: 112 },
  emptyText: { color: colors.muted, fontSize: 12, paddingHorizontal: 8, paddingTop: 15 },
  emptyList: { textAlign: 'center', color: colors.muted, marginTop: 30 },
});
