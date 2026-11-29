import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, SafeAreaView, StatusBar, StyleSheet, View } from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import chatData from './chats.json';
import BottomNav from './components/BottomNav';
import ChatThread from './components/ChatThread';
import ChatsScreen from './screens/ChatsScreen';
import ContactsScreen from './screens/ContactsScreen';
import HomeScreen from './screens/HomeScreen';
import OnboardingScreen from './screens/OnboardingScreen';
import ProfileScreen from './screens/ProfileScreen';
import SettingsScreen from './screens/SettingsScreen';
import { fetchConversation, isChatServerConfigured, linkContact, sendWebhookMessage, subscribeToMessages } from './services/chatTransport';
import { registerForPushNotifications } from './services/pushNotifications';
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

function formatMessageTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function appendServerMessage(chats, serverMessage, currentUsername, activeChatId) {
  const myUsername = currentUsername.toLowerCase();
  const peerId = serverMessage.senderId === myUsername ? serverMessage.recipientId : serverMessage.senderId;
  const time = formatMessageTime(serverMessage.createdAt);
  const message = {
    id: serverMessage.id,
    from: serverMessage.senderId === myUsername ? 'me' : 'them',
    text: serverMessage.text,
    time,
    read: serverMessage.senderId === myUsername,
  };
  let matched = false;
  const next = chats.map((chat) => {
    const username = chat.handle?.replace(/^@/, '').toLowerCase();
    if (username !== peerId) return chat;
    matched = true;
    if (chat.messages.some((existing) => existing.id === message.id)) return chat;
    const isIncoming = message.from === 'them';
    return {
      ...chat,
      messages: [...chat.messages, message],
      preview: message.text,
      time,
      unread: isIncoming && chat.id !== activeChatId ? chat.unread + 1 : chat.unread,
    };
  });
  if (!matched && message.from === 'them') {
    next.push({
      id: `contact-${peerId}`,
      name: serverMessage.senderName || peerId,
      handle: `@${peerId}`,
      online: false,
      lastSeen: 'New contact',
      unread: activeChatId === `contact-${peerId}` ? 0 : 1,
      preview: message.text,
      time,
      avatarColor: serverMessage.senderAvatarColor || '#D9B8A8',
      messages: [message],
      isPersonalContact: true,
    });
  }
  return next;
}

function mergeServerContacts(chats, remoteContacts) {
  let next = [...chats];
  for (const person of remoteContacts) {
    const username = typeof person.username === 'string' ? person.username.toLowerCase() : '';
    if (!/^[a-z0-9._]{3,20}$/.test(username)) continue;
    const index = next.findIndex((chat) => chat.handle?.replace(/^@/, '').toLowerCase() === username);
    const existing = index >= 0 ? next[index] : null;
    const contact = {
      id: existing?.id || `contact-${username}`,
      name: person.name || existing?.name || username,
      handle: `@${username}`,
      online: existing?.online || false,
      lastSeen: existing?.lastSeen || 'New contact',
      unread: existing?.unread || 0,
      preview: existing?.preview || 'You’re connected',
      time: existing?.time || 'Now',
      avatarColor: person.avatarColor || existing?.avatarColor || '#D9B8A8',
      messages: existing?.messages || [],
      isPersonalContact: true,
    };
    if (index >= 0) next[index] = { ...existing, ...contact };
    else next.push(contact);
  }
  return next;
}

export default function App() {
  const [chats, setChats] = useState(chatData);
  const [activeChatId, setActiveChatId] = useState(null);
  const [section, setSection] = useState('home');
  const [profileReturnSection, setProfileReturnSection] = useState('settings');
  const [navigationStack, setNavigationStack] = useState([]);
  const [preferences, setPreferences] = useState(initialPreferences);
  const [profile, setProfile] = useState(initialProfile);
  const [accountReady, setAccountReady] = useState(false);
  const [themeMode, setThemeMode] = useState('light');
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [isScanningContact, setIsScanningContact] = useState(false);
  const [realtimeStatus, setRealtimeStatus] = useState('disconnected');
  const [pendingNotification, setPendingNotification] = useState(null);
  const handledNotificationIds = useRef(new Set());
  const theme = themes[themeMode];
  const activeChat = chats.find((chat) => chat.id === activeChatId);

  const navigateToSection = (nextSection) => {
    if (nextSection === section && !activeChatId) return;
    setNavigationStack((stack) => [...stack, { section, activeChatId, profileReturnSection }]);
    if (nextSection === 'profile') setProfileReturnSection(section);
    setActiveChatId(null);
    setSection(nextSection);
  };

  const navigateBack = () => {
    if (isScanningContact) {
      setIsScanningContact(false);
      return true;
    }
    if (navigationStack.length > 0) {
      const previous = navigationStack[navigationStack.length - 1];
      setNavigationStack((stack) => stack.slice(0, -1));
      setSection(previous.section);
      setActiveChatId(previous.activeChatId);
      setProfileReturnSection(previous.profileReturnSection);
      return true;
    }
    if (activeChatId) {
      setActiveChatId(null);
      return true;
    }
    if (section === 'profile') {
      setSection(profileReturnSection);
      return true;
    }
    return false;
  };

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', navigateBack);
    return () => subscription.remove();
  }, [activeChatId, isScanningContact, navigationStack, profileReturnSection, section]);

  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const receiveResponse = (response) => {
      const data = response?.notification?.request?.content?.data;
      if (data?.type === 'chat-message' && typeof data.chatUsername === 'string') {
        const notificationId = response.notification.request.identifier;
        if (notificationId && handledNotificationIds.current.has(notificationId)) return;
        if (notificationId) handledNotificationIds.current.add(notificationId);
        setPendingNotification(data);
        Notifications.clearLastNotificationResponseAsync().catch(() => {});
      }
    };
    const subscription = Notifications.addNotificationResponseReceivedListener(receiveResponse);
    Notifications.getLastNotificationResponseAsync().then(receiveResponse).catch(() => {});
    return () => subscription.remove();
  }, []);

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

  useEffect(() => {
    if (!accountReady || !profile.username || !isChatServerConfigured) return;
    registerForPushNotifications(profile.username).catch((error) => {
      console.warn('Push notifications are not set up yet:', error.message);
    });
  }, [accountReady, profile.username]);

  useEffect(() => {
    if (!settingsLoaded) return;
    AsyncStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(chats.filter((chat) => chat.isPersonalContact))).catch(() => {});
  }, [settingsLoaded, chats]);

  useEffect(() => {
    if (!accountReady || !profile.username || !isChatServerConfigured) {
      setRealtimeStatus('disconnected');
      return undefined;
    }
    return subscribeToMessages(profile.username, (event) => {
      if (event.type === 'contacts:snapshot') {
        setChats((items) => mergeServerContacts(items, event.contacts));
      } else if (event.type === 'contact:new') {
        setChats((items) => mergeServerContacts(items, [event.contact]));
      } else if (event.type === 'message:new') {
        setChats((items) => appendServerMessage(items, event.message, profile.username, activeChatId));
      }
    }, setRealtimeStatus);
  }, [accountReady, profile.username, activeChatId]);

  useEffect(() => {
    if (!accountReady || !activeChat || !isChatServerConfigured || activeChat.handle === 'group') return;
    let cancelled = false;
    const peerId = activeChat.handle.replace(/^@/, '').toLowerCase();
    fetchConversation(profile.username, peerId)
      .then((messages) => {
        if (!cancelled) {
          setChats((items) => messages.reduce((next, message) => appendServerMessage(next, message, profile.username, activeChat.id), items));
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [accountReady, activeChatId, profile.username]);

  useEffect(() => {
    if (!pendingNotification || !settingsLoaded || !accountReady) return;
    const username = pendingNotification.chatUsername.toLowerCase();
    if (!/^[a-z0-9._]{3,20}$/.test(username) || username === profile.username.toLowerCase()) {
      setPendingNotification(null);
      return;
    }
    let target = chats.find((chat) => chat.handle?.replace(/^@/, '').toLowerCase() === username);
    if (!target) {
      const contact = {
        username,
        name: pendingNotification.chatName || username,
        avatarColor: pendingNotification.avatarColor || '#D9B8A8',
      };
      const withContact = mergeServerContacts(chats, [contact]);
      target = withContact.find((chat) => chat.handle?.replace(/^@/, '').toLowerCase() === username);
      setChats(withContact);
    }
    if (target.id !== activeChatId) {
      setNavigationStack((stack) => [...stack, { section, activeChatId, profileReturnSection }]);
      setSection('chats');
      setActiveChatId(target.id);
    }
    setChats((items) => items.map((chat) => chat.id === target.id ? { ...chat, unread: 0 } : chat));
    setPendingNotification(null);
  }, [pendingNotification, settingsLoaded, accountReady, chats, profile.username, activeChatId, section, profileReturnSection]);

  const openChat = (chat) => {
    setNavigationStack((stack) => [...stack, { section, activeChatId, profileReturnSection }]);
    setActiveChatId(chat.id);
    setChats((items) => items.map((item) => item.id === chat.id ? { ...item, unread: 0 } : item));
  };

  const sendMessage = (text) => {
    const messageText = text.trim();
    if (!messageText || !activeChat) return Promise.resolve();
    if (activeChat.handle === 'group') return Promise.reject(new Error('Real-time sending is available in direct chats.'));
    const senderId = profile.username.toLowerCase();
    const recipientId = activeChat.handle.replace(/^@/, '').toLowerCase();
    return sendWebhookMessage({ senderId, recipientId, senderName: profile.name, senderAvatarColor: profile.avatarColor, text: messageText }).then((message) => {
      setChats((items) => appendServerMessage(items, message, profile.username, activeChat.id));
    });
  };

  const togglePreference = (key) => {
    setPreferences((current) => ({ ...current, [key]: !current[key] }));
  };

  const createAccount = ({ name, username }) => {
    setProfile({ ...initialProfile, name, username });
    setAccountReady(true);
    setNavigationStack([]);
    setSection('home');
  };

  const addContact = async (person) => {
    if (person.username.toLowerCase() === profile.username.toLowerCase()) return { added: false };
    const syncContact = () => linkContact({
      senderId: profile.username,
      senderName: profile.name,
      senderAvatarColor: profile.avatarColor,
      recipientId: person.username,
      recipientName: person.name,
      recipientAvatarColor: person.avatarColor,
    });
    const alreadyAdded = chats.some((chat) => chat.handle?.replace(/^@/, '').toLowerCase() === person.username.toLowerCase());
    if (alreadyAdded) {
      try {
        await syncContact();
        return { added: false, synced: true };
      } catch (error) {
        return { added: false, synced: false, error: error.message };
      }
    }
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
    const next = [...chats, contact];
    setChats(next);
    try {
      await syncContact();
      return { added: true, synced: true };
    } catch (error) {
      return { added: true, synced: false, error: error.message };
    }
  };

  const openProfile = () => {
    navigateToSection('profile');
  };

  const renderSection = () => {
    if (section === 'chats') return <ChatsScreen chats={chats} onOpenChat={openChat} onNavigate={navigateToSection} />;
    if (section === 'contacts') return <ContactsScreen chats={chats} profile={profile} onAddContact={addContact} onOpenChat={openChat} scanning={isScanningContact} onScanningChange={setIsScanningContact} />;
    if (section === 'profile') {
      return <ProfileScreen profile={profile} onChange={setProfile} onBack={navigateBack} />;
    }
    if (section === 'settings') {
      return <SettingsScreen profile={profile} preferences={preferences} themeMode={themeMode} onToggle={togglePreference} onToggleTheme={() => setThemeMode((current) => current === 'light' ? 'dark' : 'light')} onOpenProfile={openProfile} />;
    }
    return <HomeScreen chats={chats} profile={profile} onOpenChat={openChat} onNavigate={navigateToSection} onOpenProfile={openProfile} />;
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
              onBack={navigateBack}
              onSendMessage={sendMessage}
              realtimeStatus={realtimeStatus}
              realtimeEnabled={isChatServerConfigured}
            />
          ) : section === 'profile' ? (
            <View style={styles.screen}>{renderSection()}</View>
          ) : (
            <View style={styles.screen}>{renderSection()}</View>
          )}
          {settingsLoaded && accountReady && !activeChat && section !== 'profile' && !isScanningContact && <BottomNav activeSection={section} onNavigate={navigateToSection} />}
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
