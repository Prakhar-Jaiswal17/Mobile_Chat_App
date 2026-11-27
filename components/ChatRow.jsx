import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Avatar from './Avatar';
import { colors } from '../theme';

export default function ChatRow({ chat, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.72} style={styles.row}>
      <Avatar person={chat} size={54} online={chat.online} />
      <View style={styles.info}>
        <View style={styles.nameLine}>
          <Text style={styles.name} numberOfLines={1}>{chat.name}</Text>
          <Text style={styles.time}>{chat.time}</Text>
        </View>
        <View style={styles.previewLine}>
          <Text numberOfLines={1} style={[styles.preview, chat.unread > 0 && styles.previewUnread]}>{chat.preview}</Text>
          {chat.unread > 0 ? (
            <View style={styles.unreadBadge}><Text style={styles.unreadText}>{chat.unread}</Text></View>
          ) : chat.pinned ? <Text style={styles.pin}>⌖</Text> : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 76, flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  info: { flex: 1, marginLeft: 13, borderBottomWidth: 1, borderColor: colors.line, paddingBottom: 13, paddingTop: 3 },
  nameLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  name: { flex: 1, color: colors.ink, fontSize: 14, fontWeight: '700', marginRight: 8 },
  time: { color: '#A0A69F', fontSize: 10, fontWeight: '500' },
  previewLine: { flexDirection: 'row', alignItems: 'center' },
  preview: { flex: 1, color: '#959C95', fontSize: 12 },
  previewUnread: { color: '#4C554D', fontWeight: '600' },
  unreadBadge: { minWidth: 19, height: 19, borderRadius: 10, paddingHorizontal: 5, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  unreadText: { color: '#FFF', fontSize: 10, fontWeight: '700' },
  pin: { color: '#AEB5AE', fontSize: 15, marginLeft: 8 },
});
