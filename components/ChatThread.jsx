import React, { useEffect, useState } from 'react';
import { FlatList, Keyboard, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Avatar from './Avatar';
import { useTheme } from '../theme';

const iconButtonStyle = StyleSheet.create({
  button: { width: 38, height: 42, alignItems: 'center', justifyContent: 'center' },
});

function IconButton({ children, onPress, accessibilityLabel }) {
  return (
    <TouchableOpacity onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={iconButtonStyle.button}>
      {children}
    </TouchableOpacity>
  );
}

export default function ChatThread({ chat, onBack, onSendMessage, realtimeStatus, realtimeEnabled }) {
  const colors = useTheme();
  const styles = makeStyles(colors);
  const [draft, setDraft] = useState('');
  const [sendError, setSendError] = useState('');
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const statusLabel = !realtimeEnabled ? 'Server not configured' : realtimeStatus === 'connected' ? 'Live chat' : 'Reconnecting…';

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const send = async () => {
    const message = draft.trim();
    if (!message) return;
    setSendError('');
    try {
      await onSendMessage(message);
      setDraft('');
    } catch (error) {
      setSendError(error.message || 'Message could not be sent.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
      enabled
    >
      <View style={styles.header}>
        <IconButton onPress={onBack} accessibilityLabel="Back to messages"><Text style={styles.backArrow}>‹</Text></IconButton>
        <Avatar person={chat} size={42} online={chat.online} />
        <View style={styles.title}>
          <Text style={styles.name}>{chat.name}</Text>
          <Text style={styles.status}>{statusLabel}</Text>
        </View>
        <IconButton accessibilityLabel="Search conversation"><Text style={styles.headerIcon}>⌕</Text></IconButton>
        <IconButton accessibilityLabel="More conversation options"><Text style={styles.headerIcon}>•••</Text></IconButton>
      </View>

      <FlatList
        style={styles.flex}
        data={chat.messages}
        keyExtractor={(message) => message.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.messageList}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        ListHeaderComponent={<Text style={styles.dayLabel}>TODAY</Text>}
        renderItem={({ item: message }) => {
          const mine = message.from === 'me';
          return (
            <View style={[styles.messageRow, mine ? styles.messageRowMine : styles.messageRowTheirs]}>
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
        }}
      />

      <View>
        {sendError ? <Text accessibilityRole="alert" style={styles.sendError}>{sendError}</Text> : null}
        <View style={[styles.composerWrap, Platform.OS === 'android' && keyboardVisible && styles.composerWrapKeyboard]}>
          <TouchableOpacity style={styles.attachButton} accessibilityLabel="Attach a file"><Text style={styles.attachPlus}>＋</Text></TouchableOpacity>
          <View style={styles.composer}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Write a message..."
              placeholderTextColor={colors.mutedSoft}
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
      </View>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  flex: { flex: 1 },
  header: { height: 66, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, backgroundColor: colors.surface, borderBottomWidth: 1, borderColor: colors.line },
  backArrow: { fontSize: 38, color: colors.ink, lineHeight: 42, marginTop: -4 },
  title: { marginLeft: 10, flex: 1 },
  name: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  status: { color: colors.green, fontSize: 11, marginTop: 3 },
  sendError: { color: '#B74D3F', fontSize: 11, paddingHorizontal: 18, paddingTop: 8 },
  headerIcon: { fontSize: 24, color: colors.ink, lineHeight: 30 },
  messageList: { paddingHorizontal: 16, paddingTop: 21, paddingBottom: 20, flexGrow: 1, justifyContent: 'flex-end' },
  dayLabel: { color: colors.mutedSoft, fontSize: 9, fontWeight: '700', letterSpacing: 1.3, textAlign: 'center', marginBottom: 23 },
  messageRow: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 15, gap: 8 },
  messageRowMine: { justifyContent: 'flex-end' },
  messageRowTheirs: { justifyContent: 'flex-start' },
  messageContent: { maxWidth: '78%', borderRadius: 17, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 8 },
  messageContentMine: { backgroundColor: colors.messageMine, borderBottomRightRadius: 5 },
  messageContentTheirs: { backgroundColor: colors.surface, borderBottomLeftRadius: 5 },
  messageText: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  messageTextMine: { color: colors.messageMineText },
  messageMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 5, marginTop: 4 },
  messageTime: { color: colors.muted, fontSize: 9 },
  messageTimeMine: { color: 'rgba(255,255,255,0.65)' },
  readMark: { color: '#C6E0CE', fontSize: 10, fontWeight: '700' },
  senderName: { color: colors.green, fontSize: 10, fontWeight: '700', marginBottom: 3 },
  composerWrap: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, flexShrink: 0, paddingHorizontal: 12, paddingTop: 9, paddingBottom: Platform.OS === 'ios' ? 10 : 16, backgroundColor: colors.background, borderTopWidth: 1, borderColor: colors.line, elevation: 2, zIndex: 2 },
  composerWrapKeyboard: { marginBottom: 37 },
  attachButton: { width: 38, height: 42, alignItems: 'center', justifyContent: 'center' },
  attachPlus: { fontSize: 29, color: colors.green, fontWeight: '300' },
  composer: { flex: 1, minWidth: 0, minHeight: 50, borderWidth: 1, borderColor: colors.line, borderRadius: 15, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 },
  composerInput: { flex: 1, minWidth: 0, minHeight: 48, color: colors.ink, fontSize: 14, lineHeight: 20, maxHeight: 112, paddingVertical: 10, textAlignVertical: 'center', includeFontPadding: false },
  emojiButton: { marginLeft: 5, padding: 2 },
  emoji: { fontSize: 20 },
  sendButton: { width: 46, height: 46, flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: colors.green },
  sendButtonIdle: { backgroundColor: colors.green },
  sendArrow: { color: colors.white, fontSize: 23, lineHeight: 27, fontWeight: '500' },
});
