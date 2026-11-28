import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme';

export default function Avatar({ person, size = 54, online = false }) {
  const colors = useTheme();
  return (
    <View style={{ width: size, height: size }}>
      <View style={[styles.avatar, { width: size, height: size, backgroundColor: person.avatarColor, borderRadius: size / 2 }]}>
        <Text style={[styles.initials, { fontSize: size * 0.28 }]}>{person.initials}</Text>
      </View>
      {online && <View style={[styles.onlineDot, { width: Math.max(10, size * 0.23), height: Math.max(10, size * 0.23), right: 0, bottom: 0, backgroundColor: colors.online, borderColor: colors.background }]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  initials: { color: 'rgba(43,52,44,0.72)', fontWeight: '700', letterSpacing: 0.2 },
  onlineDot: { position: 'absolute', borderWidth: 2.5, borderRadius: 10 },
});
