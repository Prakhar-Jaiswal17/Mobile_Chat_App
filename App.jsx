import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, StyleSheet, View } from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import BottomNav from './components/BottomNav';
import ChatThread from './components/ChatThread';
import ChatsScreen from './screens/ChatsScreen';
import ContactsScreen from './screens/ContactsScreen';
import HomeScreen from './screens/HomeScreen';
import OnboardingScreen from './screens/OnboardingScreen';
import ProfileScreen from './screens/ProfileScreen';
import SettingsScreen from './screens/SettingsScreen';
import { fetchConversation, linkContact, markConversationRead, removePushToken, sendWebhookMessage, subscribeToContacts, subscribeToConversation, subscribeToUserConversations } from './services/chatTransport';
import { loadAccountProfile, loginAccount, observeAuth, registerAccount, signOutAccount, updateAccountProfile } from './services/firebaseAccounts';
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
      uid: serverMessage.senderUid,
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
      uid: person.uid || existing?.uid,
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

function applyConversationMetadata(chats, conversations, uid) {
  return chats.map((chat) => {
    if (!chat.uid) return chat;
    const conversation = conversations.find((item) => item.memberUids?.includes(chat.uid));
    if (!conversation) return chat;
    const lastMessageAt = conversation.lastMessageAt?.toDate?.();
    return {
      ...chat,
      unread: Number(conversation.unreadByUid?.[uid]) || 0,
      preview: conversation.lastMessage || chat.preview,
      time: lastMessageAt ? formatMessageTime(lastMessageAt) : chat.time,
      lastMessageAt: lastMessageAt?.getTime?.() || chat.lastMessageAt || 0,
    };
  });
}

export default function App() {
  const messageSound = useAudioPlayer(require('./assets/message-tone.wav'));
  const [chats, setChats] = useState([]);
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
  const pushTokenRef = useRef(null);
  const conversationsRef = useRef([]);
  const handledNotificationIds = useRef(new Set());
  const authEventIdRef = useRef(0);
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
    let settingsReady = false;
    let authReady = false;
    const finishLoading = () => {
      if (isMounted && settingsReady && authReady) setSettingsLoaded(true);
    };
    AsyncStorage.getItem(SETTINGS_STORAGE_KEY)
      .then((savedSettings) => {
        if (!isMounted) return;
        if (savedSettings) {
          const parsedSettings = JSON.parse(savedSettings);
          if (parsedSettings.themeMode === 'dark' || parsedSettings.themeMode === 'light') setThemeMode(parsedSettings.themeMode);
          if (parsedSettings.preferences && typeof parsedSettings.preferences === 'object') {
            setPreferences({ ...initialPreferences, ...parsedSettings.preferences });
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        settingsReady = true;
        finishLoading();
      });
    const unsubscribe = observeAuth(async (user) => {
      if (!isMounted) return;
      const authEventId = ++authEventIdRef.current;
      authReady = true;
      if (!user) {
        setProfile(initialProfile);
        setChats([]);
        setAccountReady(false);
        finishLoading();
        return;
      }
      try {
        const savedProfile = await loadAccountProfile(user);
        if (!isMounted || authEventId !== authEventIdRef.current) return;
        if (savedProfile?.username && savedProfile?.name) {
          setProfile({ ...initialProfile, ...savedProfile });
          setAccountReady(true);
        }
      } catch (error) {
        if (!isMounted || authEventId !== authEventIdRef.current) return;
        console.warn('Could not load the Firebase profile:', error.message);
      }
      finishLoading();
    });
    return () => { isMounted = false; unsubscribe(); };
  }, []);

  useEffect(() => {
    setAudioModeAsync({ interruptionMode: 'mixWithOthers', playsInSilentMode: false }).catch((error) => {
      console.warn('Could not configure message sounds:', error.message);
    });
  }, []);

  useEffect(() => {
    if (!settingsLoaded) return;
    AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ themeMode, preferences })).catch(() => {});
  }, [settingsLoaded, themeMode, preferences]);

  useEffect(() => {
    conversationsRef.current = [];
  }, [profile.uid]);

  useEffect(() => {
    if (!accountReady || !profile.uid) return;
    registerForPushNotifications(profile.uid).then((token) => { pushTokenRef.current = token; }).catch((error) => {
      console.warn('Push notifications are not set up yet:', error.message);
    });
  }, [accountReady, profile.uid]);

  useEffect(() => {
    if (!accountReady || !profile.uid) {
      setRealtimeStatus('disconnected');
      return undefined;
    }
    return subscribeToContacts(profile.uid, (contacts) => {
      setChats((items) => applyConversationMetadata(mergeServerContacts(items, contacts), conversationsRef.current, profile.uid));
    }, (error) => console.warn('Could not sync contacts:', error.message));
  }, [accountReady, profile.uid]);

  useEffect(() => {
    if (!accountReady || !profile.uid) return undefined;
    return subscribeToUserConversations(profile.uid, (conversations) => {
      conversationsRef.current = conversations;
      setChats((items) => applyConversationMetadata(items, conversations, profile.uid));
    }, (error) => console.warn('Could not sync unread counts:', error.message));
  }, [accountReady, profile.uid]);

  useEffect(() => {
    if (!accountReady || !activeChat?.uid || activeChat.handle === 'group' || !profile.uid) return;
    let cancelled = false;
    const peerUid = activeChat.uid;
    setRealtimeStatus('connecting');
    fetchConversation(profile.uid, peerUid)
      .then((messages) => {
        if (!cancelled) {
          setChats((items) => messages.reduce((next, message) => appendServerMessage(next, message, profile.username, activeChat.id), items));
        }
      })
      .catch(() => {});
    const unsubscribe = subscribeToConversation(profile.uid, peerUid, (event) => {
      const incoming = event.message.recipientUid === profile.uid;
      if (incoming) {
        markConversationRead(profile.uid, peerUid).catch((error) => {
          console.warn('Could not clear conversation unread count:', error.message);
        });
      }
      if (incoming && preferences.sounds) {
        messageSound.seekTo(0).then(() => messageSound.play()).catch((error) => {
          console.warn('Could not play the message sound:', error.message);
        });
      }
      setChats((items) => appendServerMessage(items, event.message, profile.username, activeChat.id));
    }, setRealtimeStatus);
    return () => { cancelled = true; unsubscribe(); };
  }, [accountReady, activeChatId, messageSound, preferences.sounds, profile.uid, profile.username]);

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
        uid: pendingNotification.chatUid,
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
    if (profile.uid && target.uid) {
      markConversationRead(profile.uid, target.uid).catch((error) => {
        console.warn('Could not clear conversation unread count:', error.message);
      });
    }
    setPendingNotification(null);
  }, [pendingNotification, settingsLoaded, accountReady, chats, profile.username, activeChatId, section, profileReturnSection]);

  const openChat = (chat) => {
    setNavigationStack((stack) => [...stack, { section, activeChatId, profileReturnSection }]);
    setActiveChatId(chat.id);
    setChats((items) => items.map((item) => item.id === chat.id ? { ...item, unread: 0 } : item));
    if (profile.uid && chat.uid) {
      markConversationRead(profile.uid, chat.uid).catch((error) => {
        console.warn('Could not clear conversation unread count:', error.message);
      });
    }
  };

  const sendMessage = (text) => {
    const messageText = text.trim();
    if (!messageText || !activeChat) return Promise.resolve();
    if (activeChat.handle === 'group') return Promise.reject(new Error('Real-time sending is available in direct chats.'));
    const recipientUsername = activeChat.handle.replace(/^@/, '').toLowerCase();
    return sendWebhookMessage({
      senderUid: profile.uid,
      recipientUid: activeChat.uid,
      senderUsername: profile.username,
      recipientUsername,
      senderName: profile.name,
      senderAvatarColor: profile.avatarColor,
      text: messageText,
    }).then((message) => {
      setChats((items) => appendServerMessage(items, message, profile.username, activeChat.id));
    });
  };

  const togglePreference = (key) => {
    setPreferences((current) => ({ ...current, [key]: !current[key] }));
  };

  const createAccount = async (credentials) => {
    const createdProfile = await registerAccount(credentials);
    setProfile({ ...initialProfile, ...createdProfile });
    setAccountReady(true);
    setNavigationStack([]);
    setActiveChatId(null);
    setSection('chats');
  };

  const signIn = async (credentials) => {
    const signedInProfile = await loginAccount(credentials);
    setProfile({ ...initialProfile, ...signedInProfile });
    setAccountReady(true);
    setNavigationStack([]);
    setActiveChatId(null);
    setSection('chats');
  };

  const updateProfile = async (updates) => {
    const updated = await updateAccountProfile(profile.uid, updates);
    setProfile((current) => ({ ...current, ...updated }));
  };

  const addContact = async (person) => {
    if (person.username.toLowerCase() === profile.username.toLowerCase()) return { added: false };
    const alreadyAdded = chats.some((chat) => chat.handle?.replace(/^@/, '').toLowerCase() === person.username.toLowerCase());
    try {
      const remotePerson = await linkContact({ uid: profile.uid, ...person });
      const contact = {
        uid: remotePerson.uid,
        id: `contact-${remotePerson.username}`,
        name: remotePerson.name,
        handle: `@${remotePerson.username}`,
        online: false,
        lastSeen: 'New contact',
        unread: 0,
        preview: 'You’re connected',
        time: 'Now',
        avatarColor: remotePerson.avatarColor || '#D9B8A8',
        messages: [],
        isPersonalContact: true,
      };
      setChats((items) => mergeServerContacts(items, [contact]));
      return { added: !alreadyAdded, synced: true };
    } catch (error) {
      return { added: false, synced: false, error: error.message };
    }
  };

  const signOut = async () => {
    if (pushTokenRef.current && profile.uid) {
      await removePushToken(profile.uid, pushTokenRef.current).catch(() => {});
      pushTokenRef.current = null;
    }
    await signOutAccount();
    setNavigationStack([]);
    setSection('home');
  };

  const openProfile = () => {
    navigateToSection('profile');
  };

  const renderSection = () => {
    if (section === 'chats') return <ChatsScreen chats={chats} onOpenChat={openChat} onNavigate={navigateToSection} />;
    if (section === 'contacts') return <ContactsScreen chats={chats} profile={profile} onAddContact={addContact} onOpenChat={openChat} scanning={isScanningContact} onScanningChange={setIsScanningContact} />;
    if (section === 'profile') {
      return <ProfileScreen profile={profile} onChange={updateProfile} onBack={navigateBack} />;
    }
    if (section === 'settings') {
      return <SettingsScreen profile={profile} preferences={preferences} themeMode={themeMode} onToggle={togglePreference} onToggleTheme={() => setThemeMode((current) => current === 'light' ? 'dark' : 'light')} onOpenProfile={openProfile} onSignOut={signOut} />;
    }
    return <HomeScreen chats={chats} profile={profile} onOpenChat={openChat} onNavigate={navigateToSection} onOpenProfile={openProfile} />;
  };

  return (
    <ThemeContext.Provider value={themeMode}>
      <SafeAreaProvider>
        <SafeAreaView edges={['top', 'right', 'bottom', 'left']} style={[styles.safeArea, { backgroundColor: theme.background }]}>
          <ExpoStatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
          <View style={styles.content}>
            {!settingsLoaded ? (
              <View style={[styles.loadingScreen, { backgroundColor: theme.background }]} />
            ) : !accountReady ? (
              <OnboardingScreen onCreateAccount={createAccount} onSignIn={signIn} />
            ) : activeChat ? (
              <ChatThread
                chat={activeChat}
                onBack={navigateBack}
                onSendMessage={sendMessage}
                realtimeStatus={realtimeStatus}
                realtimeEnabled={Boolean(activeChat.uid)}
              />
            ) : section === 'profile' ? (
              <View style={styles.screen}>{renderSection()}</View>
            ) : (
              <View style={styles.screen}>{renderSection()}</View>
            )}
            {settingsLoaded && accountReady && !activeChat && section !== 'profile' && !isScanningContact && <BottomNav activeSection={section} unreadCount={chats.filter((chat) => Number(chat.unread) > 0).length} onNavigate={navigateToSection} />}
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    </ThemeContext.Provider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: { flex: 1, position: 'relative' },
  screen: { flex: 1 },
  loadingScreen: { flex: 1 },
});
