import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../theme';

const items = [
  { id: 'home', label: 'Home', icon: '⌂' },
  { id: 'chats', label: 'Chats', icon: '▤' },
  { id: 'contacts', label: 'Contacts', icon: '♧' },
  { id: 'settings', label: 'Settings', icon: '⚙' },
];

export default function BottomNav({ activeSection, onNavigate }) {
  return (
    <View style={styles.nav}>
      {items.map((item) => {
        const active = activeSection === item.id;
        return (
          <TouchableOpacity
            key={item.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={item.label}
            onPress={() => onNavigate(item.id)}
            style={styles.item}
          >
            <View>
              <Text style={[styles.icon, active && styles.iconActive]}>{item.icon}</Text>
              {active && <View style={styles.dot} />}
            </View>
            <Text style={[styles.label, active && styles.labelActive]}>{item.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { height: 68, backgroundColor: colors.surface, borderTopWidth: 1, borderColor: '#F0F1EE', flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingBottom: 4 },
  item: { alignItems: 'center', justifyContent: 'center', minWidth: 62, minHeight: 54 },
  icon: { color: '#A8AEA8', fontSize: 21, height: 24, textAlign: 'center' },
  iconActive: { color: colors.green },
  label: { color: '#A1A8A1', fontSize: 10, marginTop: 2, fontWeight: '600' },
  labelActive: { color: colors.green },
  dot: { position: 'absolute', width: 4, height: 4, borderRadius: 2, backgroundColor: colors.green, top: 0, right: -4 },
});
