import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { authErrorMessage } from '../services/firebaseAccounts';
import { useTheme } from '../theme';

export default function OnboardingScreen({ onCreateAccount, onSignIn }) {
  const colors = useTheme();
  const styles = makeStyles(colors);
  const [mode, setMode] = useState('signup');
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const scrollViewRef = useRef(null);
  const usernameInputRef = useRef(null);
  const emailInputRef = useRef(null);
  const passwordInputRef = useRef(null);
  const keepFocusedFieldVisible = () => setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 350);

  useEffect(() => {
    const listener = Keyboard.addListener('keyboardDidShow', () => scrollViewRef.current?.scrollToEnd({ animated: true }));
    return () => listener.remove();
  }, []);

  const submit = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.includes('@')) return setError('Enter a valid email address.');
    if (password.length < 6) return setError('Use a password with at least 6 characters.');
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const cleanUsername = username.trim().replace(/^@+/, '').toLowerCase();
    if (mode === 'signup' && cleanName.length < 2) return setError('Enter your name to continue.');
    if (mode === 'signup' && !/^[a-z0-9._]{3,20}$/.test(cleanUsername)) {
      return setError('Use 3–20 characters: letters, numbers, dots, or underscores.');
    }
    setBusy(true);
    setError('');
    try {
      if (mode === 'signup') await onCreateAccount({ name: cleanName, username: cleanUsername, email: cleanEmail, password });
      else await onSignIn({ email: cleanEmail, password });
    } catch (submitError) {
      setError(authErrorMessage(submitError));
    } finally {
      setBusy(false);
    }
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
        <Text style={styles.title}>{mode === 'signup' ? <>Let’s make this{'\n'}your space.</> : 'Welcome back.'}</Text>
        <Text style={styles.subtitle}>{mode === 'signup' ? 'Create an account to chat securely across your devices.' : 'Sign in to pick up where your conversations left off.'}</Text>

        <View style={styles.form}>
          {mode === 'signup' ? <>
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
            <Text style={[styles.label, styles.fieldLabel]}>USERNAME</Text>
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
                returnKeyType="next"
                maxLength={20}
                onSubmitEditing={() => emailInputRef.current?.focus()}
                onFocus={keepFocusedFieldVisible}
              />
            </View>
            <Text style={styles.hint}>3–20 characters. Letters, numbers, dots, and underscores.</Text>
          </> : null}

          <Text style={[styles.label, mode === 'signin' && styles.labelFirst]}>EMAIL ADDRESS</Text>
          <TextInput
            ref={emailInputRef}
            value={email}
            onChangeText={(value) => { setEmail(value); setError(''); }}
            style={styles.input}
            placeholder="you@example.com"
            placeholderTextColor={colors.inputPlaceholder}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            onSubmitEditing={() => passwordInputRef.current?.focus()}
            onFocus={keepFocusedFieldVisible}
          />
          <Text style={[styles.label, styles.fieldLabel]}>PASSWORD</Text>
          <TextInput
            ref={passwordInputRef}
            value={password}
            onChangeText={(value) => { setPassword(value); setError(''); }}
            style={styles.input}
            placeholder="At least 6 characters"
            placeholderTextColor={colors.inputPlaceholder}
            secureTextEntry
            autoCapitalize="none"
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            textContentType={mode === 'signup' ? 'newPassword' : 'password'}
            returnKeyType="done"
            onSubmitEditing={submit}
            onFocus={keepFocusedFieldVisible}
          />
          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
          <TouchableOpacity onPress={submit} disabled={busy} style={[styles.button, busy && styles.buttonDisabled]} activeOpacity={0.8} accessibilityRole="button">
            <Text style={styles.buttonText}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}</Text>
            {!busy ? <Text style={styles.buttonArrow}>›</Text> : null}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => { setMode((current) => current === 'signup' ? 'signin' : 'signup'); setError(''); }} style={styles.modeToggle}>
            <Text style={styles.modeToggleText}>{mode === 'signup' ? 'Already have an account? ' : 'New to ChatApp? '}</Text>
            <Text style={styles.modeToggleAction}>{mode === 'signup' ? 'Sign in' : 'Create account'}</Text>
          </TouchableOpacity>
          {mode === 'signup' ? <Text style={styles.privacyNote}>Your sign-in is secured by Firebase Authentication.</Text> : null}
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
  labelFirst: { marginTop: 0 },
  input: { height: 54, paddingHorizontal: 16, borderRadius: 15, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, color: colors.ink, fontSize: 15 },
  fieldLabel: { marginTop: 20 },
  usernameInput: { height: 54, paddingHorizontal: 16, borderRadius: 15, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, flexDirection: 'row', alignItems: 'center' },
  atSign: { color: colors.green, fontSize: 16, fontWeight: '700', marginRight: 6 },
  usernameTextInput: { flex: 1, height: '100%', color: colors.ink, fontSize: 15, paddingVertical: 0 },
  hint: { color: colors.mutedSoft, fontSize: 11, lineHeight: 16, marginTop: 8 },
  error: { color: '#C45C4A', fontSize: 12, lineHeight: 17, marginTop: 9 },
  button: { height: 54, backgroundColor: colors.green, borderRadius: 16, paddingHorizontal: 18, marginTop: 25, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: colors.white, fontSize: 14, fontWeight: '700' },
  buttonArrow: { color: colors.white, fontSize: 24, lineHeight: 26, marginLeft: 8, marginTop: -2 },
  modeToggle: { flexDirection: 'row', justifyContent: 'center', marginTop: 18, paddingVertical: 6 },
  modeToggleText: { color: colors.muted, fontSize: 12 },
  modeToggleAction: { color: colors.green, fontSize: 12, fontWeight: '700' },
  privacyNote: { color: colors.mutedSoft, fontSize: 11, textAlign: 'center', marginTop: 15 },
});
