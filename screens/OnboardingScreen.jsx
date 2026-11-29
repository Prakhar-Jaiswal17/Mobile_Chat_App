import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../theme';

export default function OnboardingScreen({ onCreateAccount }) {
  const colors = useTheme();
  const styles = makeStyles(colors);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const scrollViewRef = useRef(null);
  const usernameInputRef = useRef(null);
  const keepFocusedFieldVisible = () => setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 350);

  useEffect(() => {
    const listener = Keyboard.addListener('keyboardDidShow', () => scrollViewRef.current?.scrollToEnd({ animated: true }));
    return () => listener.remove();
  }, []);

  const submit = () => {
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const cleanUsername = username.trim().replace(/^@+/, '').toLowerCase();
    if (cleanName.length < 2) {
      setError('Enter your name to continue.');
      return;
    }
    if (!/^[a-z0-9._]{3,20}$/.test(cleanUsername)) {
      setError('Use 3–20 characters: letters, numbers, dots, or underscores.');
      return;
    }
    setError('');
    onCreateAccount({ name: cleanName, username: cleanUsername });
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandMark}><Text style={styles.brandMarkText}>c.</Text></View>
        <Text style={styles.eyebrow}>WELCOME TO CHATAPP</Text>
        <Text style={styles.title}>Let’s make this{ '\n' }your space.</Text>
        <Text style={styles.subtitle}>Create your account with a name and username. You’ll be signed in on this device.</Text>

        <View style={styles.form}>
          <Text style={styles.label}>YOUR NAME</Text>
          <TextInput
            value={name}
            onChangeText={(value) => { setName(value); setError(''); }}
            style={styles.input}
            placeholder="How should we address you?"
            placeholderTextColor={colors.inputPlaceholder}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            maxLength={60}
            onSubmitEditing={() => usernameInputRef.current?.focus()}
            onFocus={keepFocusedFieldVisible}
          />

          <Text style={[styles.label, styles.usernameLabel]}>USERNAME</Text>
          <View style={styles.usernameInput}>
            <Text style={styles.atSign}>@</Text>
            <TextInput
              ref={usernameInputRef}
              value={username}
              onChangeText={(value) => { setUsername(value.replace(/\s/g, '')); setError(''); }}
              style={styles.usernameTextInput}
              placeholder="yourname"
              placeholderTextColor={colors.inputPlaceholder}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              textContentType="username"
              returnKeyType="done"
              maxLength={20}
              onSubmitEditing={submit}
              onFocus={keepFocusedFieldVisible}
            />
          </View>
          <Text style={styles.hint}>3–20 characters. Letters, numbers, dots, and underscores.</Text>
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}

          <TouchableOpacity onPress={submit} style={styles.button} activeOpacity={0.8} accessibilityRole="button">
            <Text style={styles.buttonText}>Create account and continue</Text>
            <Text style={styles.buttonArrow}>›</Text>
          </TouchableOpacity>
          <Text style={styles.privacyNote}>Your profile is saved on this device.</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (colors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 28, paddingTop: 28, paddingBottom: 40 },
  brandMark: { width: 52, height: 52, borderRadius: 18, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center', marginBottom: 30 },
  brandMarkText: { color: colors.white, fontSize: 28, fontWeight: '800', marginTop: -3 },
  eyebrow: { color: colors.green, fontSize: 10, fontWeight: '800', letterSpacing: 1.8 },
  title: { color: colors.ink, fontSize: 34, fontWeight: '800', letterSpacing: -1.2, lineHeight: 40, marginTop: 12 },
  subtitle: { color: colors.mutedStrong, fontSize: 14, lineHeight: 21, marginTop: 12, maxWidth: 340 },
  form: { marginTop: 34 },
  label: { color: colors.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1.2, marginBottom: 8 },
  input: { height: 54, paddingHorizontal: 16, borderRadius: 15, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, color: colors.ink, fontSize: 15 },
  usernameLabel: { marginTop: 20 },
  usernameInput: { height: 54, paddingHorizontal: 16, borderRadius: 15, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, flexDirection: 'row', alignItems: 'center' },
  atSign: { color: colors.green, fontSize: 16, fontWeight: '700', marginRight: 6 },
  usernameTextInput: { flex: 1, height: '100%', color: colors.ink, fontSize: 15, paddingVertical: 0 },
  hint: { color: colors.mutedSoft, fontSize: 11, lineHeight: 16, marginTop: 8 },
  error: { color: '#C45C4A', fontSize: 12, lineHeight: 17, marginTop: 9 },
  button: { height: 54, backgroundColor: colors.green, borderRadius: 16, paddingHorizontal: 18, marginTop: 25, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: colors.white, fontSize: 14, fontWeight: '700' },
  buttonArrow: { color: colors.white, fontSize: 24, lineHeight: 26, marginLeft: 8, marginTop: -2 },
  privacyNote: { color: colors.mutedSoft, fontSize: 11, textAlign: 'center', marginTop: 15 },
});
