import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../theme';

export default function ThemedDialog({ visible, title, message, icon = '✳', buttonLabel = 'Okay', onClose }) {
  const colors = useTheme();
  const styles = makeStyles(colors);

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal>
          <View style={styles.iconBadge}><Text style={styles.icon}>{icon}</Text></View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          <TouchableOpacity onPress={onClose} style={styles.button} activeOpacity={0.82} accessibilityRole="button">
            <Text style={styles.buttonText}>{buttonLabel}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(11,18,13,0.55)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  card: { width: '100%', maxWidth: 360, borderRadius: 24, paddingHorizontal: 24, paddingTop: 25, paddingBottom: 22, alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, shadowColor: '#000000', shadowOpacity: 0.2, shadowRadius: 22, shadowOffset: { width: 0, height: 10 }, elevation: 16 },
  iconBadge: { width: 48, height: 48, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.greenSoft, marginBottom: 14 },
  icon: { color: colors.green, fontSize: 23, fontWeight: '700' },
  title: { color: colors.ink, textAlign: 'center', fontSize: 18, fontWeight: '800', letterSpacing: -0.2 },
  message: { color: colors.mutedStrong, textAlign: 'center', fontSize: 13, lineHeight: 19, marginTop: 8 },
  button: { minHeight: 46, width: '100%', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.green, borderRadius: 14, marginTop: 20 },
  buttonText: { color: colors.mode === 'dark' ? '#111713' : colors.white, fontSize: 13, fontWeight: '800' },
});
