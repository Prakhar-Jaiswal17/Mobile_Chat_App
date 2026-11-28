import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../theme';

const items = [
  { id: 'home', label: 'Home', icon: '⌂' },
  { id: 'chats', label: 'Chats', icon: '▤' },
  { id: 'contacts', label: 'Contacts', icon: '♧' },
  { id: 'settings', label: 'Settings', icon: '⚙' },
];

export default function BottomNav({ activeSection, onNavigate }) {
  const colors = useTheme();
  const styles = makeStyles(colors);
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

const makeStyles = (colors) => StyleSheet.create({
  nav: { position: 'absolute', left: 18, right: 18, bottom: Platform.OS === 'ios' ? 12 : 14, height: 66, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 34, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingHorizontal: 8, shadowColor: '#000000', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 10, zIndex: 20 },
  item: { alignItems: 'center', justifyContent: 'center', flex: 1, minHeight: 54 },
  icon: { color: colors.mutedSoft, fontSize: 21, height: 24, textAlign: 'center' },
  iconActive: { color: colors.green },
  label: { color: colors.mutedSoft, fontSize: 10, marginTop: 2, fontWeight: '600' },
  labelActive: { color: colors.green },
  dot: { position: 'absolute', width: 4, height: 4, borderRadius: 2, backgroundColor: colors.green, top: 0, right: -4 },
});
