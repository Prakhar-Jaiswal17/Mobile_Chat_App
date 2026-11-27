import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export default function Avatar({ person, size = 54, online = false }) {
  return (
    <View style={{ width: size, height: size }}>
      <View style={[styles.avatar, { width: size, height: size, backgroundColor: person.avatarColor, borderRadius: size / 2 }]}>
        <Text style={[styles.initials, { fontSize: size * 0.28 }]}>{person.initials}</Text>
      </View>
      {online && <View style={[styles.onlineDot, { width: Math.max(10, size * 0.23), height: Math.max(10, size * 0.23), right: 0, bottom: 0 }]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  initials: { color: 'rgba(43,52,44,0.72)', fontWeight: '700', letterSpacing: 0.2 },
  onlineDot: { position: 'absolute', backgroundColor: '#78A784', borderWidth: 2.5, borderColor: colors.background, borderRadius: 10 },
});
