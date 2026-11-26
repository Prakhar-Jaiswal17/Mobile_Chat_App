import React, { useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import chatData from './chats.json';

const C = {
  background: '#F7F8F5',
  surface: '#FFFFFF',
  ink: '#202823',
  muted: '#929991',
  line: '#EEF0EB',
  green: '#527B64',
  greenSoft: '#E8F0E9',
};

function Avatar({ chat, size = 54, online = false }) {
  return (
    <View style={[styles.avatarWrap, { width: size, height: size }]}>
      <View style={[styles.avatar, { width: size, height: size, backgroundColor: chat.avatarColor, borderRadius: size / 2 }]}>
        <Text style={[styles.avatarText, { fontSize: size * 0.28 }]}>{chat.initials}</Text>
      </View>
      {online && <View style={[styles.onlineDot, { right: size > 40 ? 1 : 0, bottom: size > 40 ? 1 : 0 }]} />}
    </View>
  );
}

function IconButton({ children, onPress, style }) {
  return <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={[styles.iconButton, style]}>{children}</TouchableOpacity>;
}

export default function App() {
  const [chats, setChats] = useState(chatData);
  const [activeChatId, setActiveChatId] = useState(null);
  const [tab, setTab] = useState('All');
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState('');
  const activeChat = chats.find((chat) => chat.id === activeChatId);
  const filteredChats = useMemo(() => chats.filter((chat) => {
    const matchesTab = tab === 'Unread' ? chat.unread > 0 : tab === 'Groups' ? chat.handle === 'group' : true;
    const matchesQuery = `${chat.name} ${chat.preview}`.toLowerCase().includes(query.toLowerCase());
    return matchesTab && matchesQuery;
  }), [chats, query, tab]);

  const openChat = (chat) => {
    setActiveChatId(chat.id);
    setChats((items) => items.map((item) => item.id === chat.id ? { ...item, unread: 0 } : item));
  };

  const sendMessage = () => {
    const text = draft.trim();
    if (!text || !activeChat) return;
    const message = { id: `local-${Date.now()}`, from: 'me', text, time: 'Now', read: false };
    setChats((items) => items.map((item) => item.id === activeChat.id
      ? { ...item, messages: [...item.messages, message], preview: text, time: 'Now' }
      : item));
    setDraft('');
  };

  if (activeChat) {
    const messages = activeChat.messages;
    return (
      <SafeAreaView style={styles.safeArea}>
        <ExpoStatusBar style="dark" />
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={Platform.OS === 'ios' ? 6 : 0}>
          <View style={styles.threadHeader}>
            <IconButton onPress={() => setActiveChatId(null)}><Text style={styles.backArrow}>‹</Text></IconButton>
            <Avatar chat={activeChat} size={42} online={activeChat.online} />
            <View style={styles.threadTitle}>
              <Text style={styles.threadName}>{activeChat.name}</Text>
              <Text style={styles.threadStatus}>{activeChat.online ? 'Active now' : activeChat.lastSeen}</Text>
            </View>
            <IconButton><Text style={styles.headerIcon}>⌕</Text></IconButton>
            <IconButton><Text style={styles.headerIcon}>•••</Text></IconButton>
          </View>
          <ScrollView contentContainerStyle={styles.messageList} showsVerticalScrollIndicator={false}>
            <Text style={styles.dayLabel}>TODAY</Text>
            {messages.map((message) => {
              const mine = message.from === 'me';
              return (
                <View key={message.id} style={[styles.messageRow, mine ? styles.messageRowMine : styles.messageRowTheirs]}>
                  {!mine && <Avatar chat={activeChat} size={28} />}
                  <View style={[styles.messageContent, mine ? styles.messageContentMine : styles.messageContentTheirs]}>
                    {!!message.sender && <Text style={styles.senderName}>{message.sender}</Text>}
                    <Text style={[styles.messageText, mine && styles.messageTextMine]}>{message.text}</Text>
                    <View style={styles.messageMeta}>
                      <Text style={[styles.messageTime, mine && styles.messageTimeMine]}>{message.time}</Text>
                      {mine && <Text style={styles.readMark}>{message.read ? '✓✓' : '✓'}</Text>}
                    </View>
                  </View>
                </View>
              );
            })}
          </ScrollView>
          <View style={styles.composerWrap}>
            <TouchableOpacity style={styles.attachButton}><Text style={styles.attachPlus}>＋</Text></TouchableOpacity>
            <View style={styles.composer}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder="Write a message..."
                placeholderTextColor="#A5AAA4"
                style={styles.composerInput}
                multiline
                onSubmitEditing={sendMessage}
              />
              <TouchableOpacity style={styles.emojiButton}><Text style={{ fontSize: 20 }}>☺</Text></TouchableOpacity>
            </View>
            <TouchableOpacity onPress={sendMessage} style={[styles.sendButton, !draft.trim() && styles.sendButtonIdle]}>
              <Text style={styles.sendArrow}>↑</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ExpoStatusBar style="dark" />
      <View style={styles.topBar}>
        <View>
          <Text style={styles.eyebrow}>THURSDAY, NOVEMBER 26</Text>
          <Text style={styles.heading}>Messages <Text style={styles.headingDot}>.</Text></Text>
        </View>
        <View style={styles.topActions}>
          <IconButton style={styles.headerCircle}><Text style={styles.headerIcon}>⌕</Text></IconButton>
          <TouchableOpacity style={styles.newChatButton}><Text style={styles.newChatPlus}>＋</Text></TouchableOpacity>
        </View>
      </View>

      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput value={query} onChangeText={setQuery} placeholder="Search conversations" placeholderTextColor="#9BA19A" style={styles.searchInput} />
        <View style={styles.searchHint}><Text style={styles.searchHintText}>⌘ K</Text></View>
      </View>

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Online now</Text>
        <TouchableOpacity><Text style={styles.seeAll}>See all <Text style={styles.seeArrow}>›</Text></Text></TouchableOpacity>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.storyRow}>
        <TouchableOpacity style={styles.storyItem}>
          <View style={styles.addStoryCircle}><Text style={styles.storyPlus}>＋</Text></View>
          <Text style={styles.storyName}>Your status</Text>
        </TouchableOpacity>
        {chats.filter((chat) => chat.online).map((chat) => (
          <TouchableOpacity style={styles.storyItem} key={chat.id} onPress={() => openChat(chat)}>
            <View style={styles.storyRing}><Avatar chat={chat} size={54} online /></View>
            <Text style={styles.storyName} numberOfLines={1}>{chat.name.split(' ')[0]}</Text>
          </TouchableOpacity>
        ))}
        {[
          { id: 'ivy', initials: 'IP', name: 'Ivy', avatarColor: '#D4B9AA' },
          { id: 'noah', initials: 'NK', name: 'Noah', avatarColor: '#B8C7B6' },
        ].map((person) => <TouchableOpacity key={person.id} style={styles.storyItem}>
          <View style={styles.storyRing}><Avatar chat={person} size={54} online /></View>
          <Text style={styles.storyName}>{person.name}</Text>
        </TouchableOpacity>)}
      </ScrollView>

      <View style={styles.inboxTitleRow}>
        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>All messages</Text>
          <View style={styles.countPill}><Text style={styles.countText}>{chats.length}</Text></View>
        </View>
        <TouchableOpacity><Text style={styles.filterGlyph}>☷</Text></TouchableOpacity>
      </View>
      <View style={styles.tabs}>
        {['All', 'Unread', 'Groups'].map((name) => (
          <TouchableOpacity key={name} onPress={() => setTab(name)} style={[styles.tab, tab === name && styles.tabActive]}>
            <Text style={[styles.tabText, tab === name && styles.tabTextActive]}>{name}</Text>
            {name === 'Unread' && <View style={styles.tabUnreadDot} />}
          </TouchableOpacity>
        ))}
      </View>
      <FlatList
        data={tab === 'All' && !query ? [...filteredChats].sort((a, b) => Number(b.pinned) - Number(a.pinned)) : filteredChats}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.chatList}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => openChat(item)} activeOpacity={0.72} style={styles.chatRow}>
            <Avatar chat={item} size={54} online={item.online} />
            <View style={styles.chatInfo}>
              <View style={styles.chatNameLine}>
                <Text style={styles.chatName} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.chatTime}>{item.time}</Text>
              </View>
              <View style={styles.previewLine}>
                <Text numberOfLines={1} style={[styles.chatPreview, item.unread > 0 && styles.chatPreviewUnread]}>{item.preview}</Text>
                {item.unread > 0 ? <View style={styles.unreadBadge}><Text style={styles.unreadText}>{item.unread}</Text></View> : item.pinned ? <Text style={styles.pinIcon}>⌖</Text> : null}
              </View>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={styles.emptyState}>No conversations found</Text>}
      />
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem}><Text style={styles.navIcon}>⌂</Text><Text style={styles.navLabel}>Home</Text></TouchableOpacity>
        <TouchableOpacity style={styles.navItem}><View><Text style={[styles.navIcon, styles.navIconActive]}>▤</Text><View style={styles.navDot} /></View><Text style={[styles.navLabel, styles.navLabelActive]}>Chats</Text></TouchableOpacity>
        <TouchableOpacity style={styles.navItem}><Text style={styles.navIcon}>♧</Text><Text style={styles.navLabel}>Contacts</Text></TouchableOpacity>
        <TouchableOpacity style={styles.navItem}><Text style={styles.navIcon}>⚙</Text><Text style={styles.navLabel}>Settings</Text></TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: C.background, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0 },
  topBar: { paddingHorizontal: 24, paddingTop: 17, paddingBottom: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eyebrow: { fontSize: 10, letterSpacing: 1.5, color: '#A0A69F', fontWeight: '700', marginBottom: 6 },
  heading: { color: C.ink, fontWeight: '700', fontSize: 31, letterSpacing: -1 },
  headingDot: { color: C.green },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  headerCircle: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.surface },
  headerIcon: { fontSize: 25, color: C.ink, lineHeight: 30 },
  newChatButton: { width: 42, height: 42, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center', borderRadius: 15 },
  newChatPlus: { color: '#FFF', fontSize: 27, lineHeight: 30, fontWeight: '300' },
  searchBox: { marginHorizontal: 24, height: 50, borderRadius: 15, backgroundColor: C.surface, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 },
  searchIcon: { fontSize: 22, color: '#8B938C', marginRight: 10 },
  searchInput: { flex: 1, fontSize: 14, color: C.ink, paddingVertical: 0 },
  searchHint: { borderWidth: 1, borderColor: '#EEF0EC', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3 },
  searchHintText: { fontSize: 10, color: '#A7ADA7', fontWeight: '600' },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: C.ink, letterSpacing: -0.2 },
  seeAll: { color: C.muted, fontSize: 12, fontWeight: '600' },
  seeArrow: { fontSize: 18, color: C.green },
  storyRow: { paddingHorizontal: 20, gap: 19, paddingTop: 15, paddingBottom: 20 },
  storyItem: { alignItems: 'center', width: 62 },
  storyRing: { padding: 3, borderRadius: 32, borderWidth: 1.5, borderColor: '#91AA98' },
  addStoryCircle: { width: 60, height: 60, borderRadius: 30, borderWidth: 1, borderColor: '#DDE2DC', borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F0F2EE' },
  storyPlus: { fontSize: 26, color: C.green, fontWeight: '300' },
  storyName: { fontSize: 11, color: '#646D65', marginTop: 7, fontWeight: '500' },
  avatarWrap: { position: 'relative' },
  avatar: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarText: { color: 'rgba(43,52,44,0.72)', fontWeight: '700', letterSpacing: 0.2 },
  onlineDot: { position: 'absolute', width: 13, height: 13, backgroundColor: '#78A784', borderWidth: 2.5, borderColor: C.background, borderRadius: 8 },
  inboxTitleRow: { marginHorizontal: 24, marginTop: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  countPill: { backgroundColor: '#E7EDE7', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 9 },
  countText: { fontSize: 10, color: C.green, fontWeight: '700' },
  filterGlyph: { fontSize: 21, color: '#7C867D' },
  tabs: { flexDirection: 'row', marginHorizontal: 24, marginTop: 14, marginBottom: 5, gap: 8 },
  tab: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 12, flexDirection: 'row', gap: 6, alignItems: 'center' },
  tabActive: { backgroundColor: C.greenSoft },
  tabText: { fontSize: 12, color: '#8C958D', fontWeight: '600' },
  tabTextActive: { color: C.green },
  tabUnreadDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#D28A72' },
  chatList: { paddingHorizontal: 24, paddingTop: 3, paddingBottom: 8, flexGrow: 1 },
  chatRow: { minHeight: 76, flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  chatInfo: { flex: 1, marginLeft: 13, borderBottomWidth: 1, borderColor: C.line, paddingBottom: 13, paddingTop: 3 },
  chatNameLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  chatName: { flex: 1, color: C.ink, fontSize: 14, fontWeight: '700', marginRight: 8 },
  chatTime: { color: '#A0A69F', fontSize: 10, fontWeight: '500' },
  previewLine: { flexDirection: 'row', alignItems: 'center' },
  chatPreview: { flex: 1, color: '#959C95', fontSize: 12 },
  chatPreviewUnread: { color: '#4C554D', fontWeight: '600' },
  unreadBadge: { minWidth: 19, height: 19, borderRadius: 10, paddingHorizontal: 5, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  unreadText: { color: '#FFF', fontSize: 10, fontWeight: '700' },
  pinIcon: { color: '#AEB5AE', fontSize: 15, marginLeft: 8 },
  emptyState: { textAlign: 'center', color: C.muted, marginTop: 30 },
  bottomNav: { height: 67, backgroundColor: C.surface, borderTopWidth: 1, borderColor: '#F0F1EE', flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingBottom: 4 },
  navItem: { alignItems: 'center', justifyContent: 'center', minWidth: 56 },
  navIcon: { color: '#A8AEA8', fontSize: 21, height: 24 },
  navIconActive: { color: C.green },
  navLabel: { color: '#A1A8A1', fontSize: 9, marginTop: 2, fontWeight: '600' },
  navLabelActive: { color: C.green },
  navDot: { position: 'absolute', width: 4, height: 4, borderRadius: 2, backgroundColor: C.green, top: 0, right: -4 },
  threadHeader: { height: 66, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, backgroundColor: C.surface, borderBottomWidth: 1, borderColor: C.line },
  backArrow: { fontSize: 38, color: C.ink, lineHeight: 42, marginTop: -4 },
  threadTitle: { marginLeft: 10, flex: 1 },
  threadName: { color: C.ink, fontSize: 15, fontWeight: '700' },
  threadStatus: { color: C.green, fontSize: 11, marginTop: 3 },
  messageList: { paddingHorizontal: 16, paddingTop: 21, paddingBottom: 20, flexGrow: 1, justifyContent: 'flex-end' },
  dayLabel: { color: '#A4AAA4', fontSize: 9, fontWeight: '700', letterSpacing: 1.3, textAlign: 'center', marginBottom: 23 },
  messageRow: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 15, gap: 8 },
  messageRowMine: { justifyContent: 'flex-end' },
  messageRowTheirs: { justifyContent: 'flex-start' },
  messageContent: { maxWidth: '78%', borderRadius: 17, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 8 },
  messageContentMine: { backgroundColor: C.green, borderBottomRightRadius: 5 },
  messageContentTheirs: { backgroundColor: C.surface, borderBottomLeftRadius: 5 },
  messageText: { color: C.ink, fontSize: 14, lineHeight: 20 },
  messageTextMine: { color: '#FFF' },
  messageMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 5, marginTop: 4 },
  messageTime: { color: '#A3AAA3', fontSize: 9 },
  messageTimeMine: { color: 'rgba(255,255,255,0.65)' },
  readMark: { color: '#C6E0CE', fontSize: 10, fontWeight: '700' },
  senderName: { color: C.green, fontSize: 10, fontWeight: '700', marginBottom: 3 },
  composerWrap: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 14, paddingTop: 10, paddingBottom: Platform.OS === 'ios' ? 12 : 10, backgroundColor: C.background, borderTopWidth: 1, borderColor: C.line },
  attachButton: { width: 38, height: 42, alignItems: 'center', justifyContent: 'center' },
  attachPlus: { fontSize: 29, color: C.green, fontWeight: '300' },
  composer: { flex: 1, minHeight: 44, borderRadius: 15, backgroundColor: C.surface, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13 },
  composerInput: { flex: 1, color: C.ink, fontSize: 13, maxHeight: 100, paddingVertical: 10 },
  emojiButton: { marginLeft: 5, padding: 2 },
  sendButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: C.green },
  sendButtonIdle: { backgroundColor: '#91A795' },
  sendArrow: { color: '#FFF', fontSize: 23, lineHeight: 27, fontWeight: '500' },
});
