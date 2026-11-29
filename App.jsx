import React, { useEffect, useState } from 'react';
import { Platform, SafeAreaView, StatusBar, StyleSheet, View } from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import chatData from './chats.json';
import BottomNav from './components/BottomNav';
import ChatThread from './components/ChatThread';
import ChatsScreen from './screens/ChatsScreen';
import ContactsScreen from './screens/ContactsScreen';
import HomeScreen from './screens/HomeScreen';
import OnboardingScreen from './screens/OnboardingScreen';
import ProfileScreen from './screens/ProfileScreen';
import SettingsScreen from './screens/SettingsScreen';
import { ThemeContext, themes } from './theme';

const initialPreferences = {
  notifications: true,
  messagePreview: true,
  sounds: false,
};

const initialProfile = {
  name: '',
  username: '',
  bio: '',
  location: '',
  email: '',
  avatarColor: '#D9B8A8',
};
const SETTINGS_STORAGE_KEY = 'chatapp-settings-v1';
const ACCOUNT_STORAGE_KEY = 'chatapp-account-v1';
const CONTACTS_STORAGE_KEY = 'chatapp-contacts-v1';

function mergeContacts(chats, savedContacts) {
  const usernames = new Set(chats.map((chat) => chat.handle?.replace(/^@/, '').toLowerCase()));
  return [...chats, ...savedContacts.filter((contact) => {
    const username = contact.handle?.replace(/^@/, '').toLowerCase();
    if (!username || usernames.has(username)) return false;
    usernames.add(username);
    return true;
  })];
}

export default function App() {
  const [chats, setChats] = useState(chatData);
  const [activeChatId, setActiveChatId] = useState(null);
  const [section, setSection] = useState('home');
  const [profileReturnSection, setProfileReturnSection] = useState('settings');
  const [preferences, setPreferences] = useState(initialPreferences);
  const [profile, setProfile] = useState(initialProfile);
  const [accountReady, setAccountReady] = useState(false);
  const [themeMode, setThemeMode] = useState('light');
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const theme = themes[themeMode];
  const activeChat = chats.find((chat) => chat.id === activeChatId);

  useEffect(() => {
    let isMounted = true;
    Promise.all([
      AsyncStorage.getItem(SETTINGS_STORAGE_KEY),
      AsyncStorage.getItem(ACCOUNT_STORAGE_KEY),
      AsyncStorage.getItem(CONTACTS_STORAGE_KEY),
    ])
      .then(([savedSettings, savedAccount, savedContacts]) => {
        if (!isMounted) return;
        if (savedSettings) {
          const parsedSettings = JSON.parse(savedSettings);
          if (parsedSettings.themeMode === 'dark' || parsedSettings.themeMode === 'light') setThemeMode(parsedSettings.themeMode);
          if (parsedSettings.preferences && typeof parsedSettings.preferences === 'object') {
            setPreferences({ ...initialPreferences, ...parsedSettings.preferences });
          }
        }
        if (savedAccount) {
          const parsedAccount = JSON.parse(savedAccount);
          if (parsedAccount.name && parsedAccount.username) {
            setProfile({ ...initialProfile, ...parsedAccount });
            setAccountReady(true);
          }
        }
        if (savedContacts) {
          const contacts = JSON.parse(savedContacts);
          if (Array.isArray(contacts)) setChats((current) => mergeContacts(current, contacts));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setSettingsLoaded(true);
      });
    return () => { isMounted = false; };
  }, []);

  useEffect(() => {
    if (!settingsLoaded) return;
    AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ themeMode, preferences })).catch(() => {});
  }, [settingsLoaded, themeMode, preferences]);

  useEffect(() => {
    if (!settingsLoaded || !accountReady) return;
    AsyncStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(profile)).catch(() => {});
  }, [settingsLoaded, accountReady, profile]);

  const openChat = (chat) => {
    setActiveChatId(chat.id);
    setChats((items) => items.map((item) => item.id === chat.id ? { ...item, unread: 0 } : item));
  };

  const sendMessage = (text) => {
    const messageText = text.trim();
    if (!messageText || !activeChat) return;
    const message = { id: `local-${Date.now()}`, from: 'me', text: messageText, time: 'Now', read: false };
    setChats((items) => items.map((item) => item.id === activeChat.id
      ? { ...item, messages: [...item.messages, message], preview: messageText, time: 'Now' }
      : item));
  };

  const togglePreference = (key) => {
    setPreferences((current) => ({ ...current, [key]: !current[key] }));
  };

  const createAccount = ({ name, username }) => {
    setProfile({ ...initialProfile, name, username });
    setAccountReady(true);
    setSection('home');
  };

  const addContact = (person) => {
    if (person.username.toLowerCase() === profile.username.toLowerCase()) return false;
    if (chats.some((chat) => chat.handle?.replace(/^@/, '').toLowerCase() === person.username.toLowerCase())) return false;
    const contact = {
      id: `contact-${person.username}`,
      name: person.name,
      handle: `@${person.username}`,
      online: false,
      lastSeen: 'New contact',
      unread: 0,
      preview: 'You’re connected',
      time: 'Now',
      avatarColor: person.avatarColor || '#D9B8A8',
      messages: [],
      isPersonalContact: true,
    };
    setChats((current) => {
      const existing = current.find((chat) => chat.handle?.toLowerCase() === contact.handle.toLowerCase());
      if (existing) return current;
      const next = [...current, contact];
      const savedContacts = next.filter((chat) => chat.isPersonalContact);
      AsyncStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(savedContacts)).catch(() => {});
      return next;
    });
    return true;
  };

  const openProfile = () => {
    setProfileReturnSection(section);
    setSection('profile');
  };

  const renderSection = () => {
    if (section === 'chats') return <ChatsScreen chats={chats} onOpenChat={openChat} onNavigate={setSection} />;
    if (section === 'contacts') return <ContactsScreen chats={chats} profile={profile} onAddContact={addContact} onOpenChat={openChat} />;
    if (section === 'profile') {
      return <ProfileScreen profile={profile} onChange={setProfile} onBack={() => setSection(profileReturnSection)} />;
    }
    if (section === 'settings') {
      return <SettingsScreen profile={profile} preferences={preferences} themeMode={themeMode} onToggle={togglePreference} onToggleTheme={() => setThemeMode((current) => current === 'light' ? 'dark' : 'light')} onOpenProfile={openProfile} />;
    }
    return <HomeScreen chats={chats} profile={profile} onOpenChat={openChat} onNavigate={setSection} onOpenProfile={openProfile} />;
  };

  return (
    <ThemeContext.Provider value={themeMode}>
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <ExpoStatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
        <View style={styles.content}>
          {!settingsLoaded ? (
            <View style={[styles.loadingScreen, { backgroundColor: theme.background }]} />
          ) : !accountReady ? (
            <OnboardingScreen onCreateAccount={createAccount} />
          ) : activeChat ? (
            <ChatThread
              chat={activeChat}
              onBack={() => setActiveChatId(null)}
              onSendMessage={sendMessage}
            />
          ) : section === 'profile' ? (
            <View style={styles.screen}>{renderSection()}</View>
          ) : (
            <View style={styles.screen}>{renderSection()}</View>
          )}
          {settingsLoaded && accountReady && !activeChat && section !== 'profile' && <BottomNav activeSection={section} onNavigate={setSection} />}
        </View>
      </SafeAreaView>
    </ThemeContext.Provider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  content: { flex: 1, position: 'relative' },
  screen: { flex: 1 },
  loadingScreen: { flex: 1 },
});
