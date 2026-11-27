import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Avatar from './Avatar';
import { colors } from '../theme';

function IconButton({ children, onPress, accessibilityLabel }) {
  return (
    <TouchableOpacity onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={styles.iconButton}>
      {children}
    </TouchableOpacity>
  );
}

export default function ChatThread({ chat, onBack, onSendMessage }) {
  const [draft, setDraft] = useState('');
  const send = () => {
    const message = draft.trim();
    if (!message) return;
    onSendMessage(message);
    setDraft('');
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={Platform.OS === 'ios' ? 6 : 0}>
      <View style={styles.header}>
        <IconButton onPress={onBack} accessibilityLabel="Back to messages"><Text style={styles.backArrow}>‹</Text></IconButton>
        <Avatar person={chat} size={42} online={chat.online} />
        <View style={styles.title}>
          <Text style={styles.name}>{chat.name}</Text>
          <Text style={styles.status}>{chat.online ? 'Active now' : chat.lastSeen}</Text>
        </View>
        <IconButton accessibilityLabel="Search conversation"><Text style={styles.headerIcon}>⌕</Text></IconButton>
        <IconButton accessibilityLabel="More conversation options"><Text style={styles.headerIcon}>•••</Text></IconButton>
      </View>

      <ScrollView contentContainerStyle={styles.messageList} showsVerticalScrollIndicator={false}>
        <Text style={styles.dayLabel}>TODAY</Text>
        {chat.messages.map((message) => {
          const mine = message.from === 'me';
          return (
            <View key={message.id} style={[styles.messageRow, mine ? styles.messageRowMine : styles.messageRowTheirs]}>
              {!mine && <Avatar person={chat} size={28} />}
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
        <TouchableOpacity style={styles.attachButton} accessibilityLabel="Attach a file"><Text style={styles.attachPlus}>＋</Text></TouchableOpacity>
        <View style={styles.composer}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Write a message..."
            placeholderTextColor="#A5AAA4"
            style={styles.composerInput}
            multiline
            onSubmitEditing={send}
          />
          <TouchableOpacity style={styles.emojiButton} accessibilityLabel="Add emoji"><Text style={styles.emoji}>☺</Text></TouchableOpacity>
        </View>
        <TouchableOpacity onPress={send} accessibilityRole="button" accessibilityLabel="Send message" style={[styles.sendButton, !draft.trim() && styles.sendButtonIdle]}>
          <Text style={styles.sendArrow}>↑</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  iconButton: { width: 38, height: 42, alignItems: 'center', justifyContent: 'center' },
  header: { height: 66, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, backgroundColor: colors.surface, borderBottomWidth: 1, borderColor: colors.line },
  backArrow: { fontSize: 38, color: colors.ink, lineHeight: 42, marginTop: -4 },
  title: { marginLeft: 10, flex: 1 },
  name: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  status: { color: colors.green, fontSize: 11, marginTop: 3 },
  headerIcon: { fontSize: 24, color: colors.ink, lineHeight: 30 },
  messageList: { paddingHorizontal: 16, paddingTop: 21, paddingBottom: 20, flexGrow: 1, justifyContent: 'flex-end' },
  dayLabel: { color: '#A4AAA4', fontSize: 9, fontWeight: '700', letterSpacing: 1.3, textAlign: 'center', marginBottom: 23 },
  messageRow: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 15, gap: 8 },
  messageRowMine: { justifyContent: 'flex-end' },
  messageRowTheirs: { justifyContent: 'flex-start' },
  messageContent: { maxWidth: '78%', borderRadius: 17, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 8 },
  messageContentMine: { backgroundColor: colors.green, borderBottomRightRadius: 5 },
  messageContentTheirs: { backgroundColor: colors.surface, borderBottomLeftRadius: 5 },
  messageText: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  messageTextMine: { color: '#FFF' },
  messageMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 5, marginTop: 4 },
  messageTime: { color: '#A3AAA3', fontSize: 9 },
  messageTimeMine: { color: 'rgba(255,255,255,0.65)' },
  readMark: { color: '#C6E0CE', fontSize: 10, fontWeight: '700' },
  senderName: { color: colors.green, fontSize: 10, fontWeight: '700', marginBottom: 3 },
  composerWrap: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 14, paddingTop: 10, paddingBottom: Platform.OS === 'ios' ? 12 : 10, backgroundColor: colors.background, borderTopWidth: 1, borderColor: colors.line },
  attachButton: { width: 38, height: 42, alignItems: 'center', justifyContent: 'center' },
  attachPlus: { fontSize: 29, color: colors.green, fontWeight: '300' },
  composer: { flex: 1, minHeight: 44, borderRadius: 15, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13 },
  composerInput: { flex: 1, color: colors.ink, fontSize: 13, maxHeight: 100, paddingVertical: 10 },
  emojiButton: { marginLeft: 5, padding: 2 },
  emoji: { fontSize: 20 },
  sendButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.green },
  sendButtonIdle: { backgroundColor: '#91A795' },
  sendArrow: { color: '#FFF', fontSize: 23, lineHeight: 27, fontWeight: '500' },
});
