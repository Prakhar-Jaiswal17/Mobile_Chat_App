import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../theme';

export default function ScreenHeader({ eyebrow, title, action, onAction, actionLabel }) {
  const colors = useTheme();
  const styles = makeStyles(colors);
  return (
    <View style={styles.header}>
      <View>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title}>{title}<Text style={styles.dot}>.</Text></Text>
      </View>
      {action ? (
        <TouchableOpacity onPress={onAction} style={styles.action} accessibilityRole="button" accessibilityLabel={actionLabel || action}>
          <Text style={styles.actionText}>{action}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  header: { paddingHorizontal: 24, paddingTop: 17, paddingBottom: 18, minHeight: 88, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  eyebrow: { fontSize: 10, letterSpacing: 1.5, color: colors.mutedSoft, fontWeight: '700', marginBottom: 6 },
  title: { color: colors.ink, fontWeight: '700', fontSize: 31, letterSpacing: -1 },
  dot: { color: colors.green },
  action: { width: 42, height: 42, borderRadius: 15, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' },
  actionText: { color: colors.white, fontSize: 26, lineHeight: 29, fontWeight: '300' },
});
