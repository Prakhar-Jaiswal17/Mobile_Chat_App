import React, { useState } from 'react';
import { Platform, SafeAreaView, StatusBar, StyleSheet, View } from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import chatData from './chats.json';
import BottomNav from './components/BottomNav';
import ChatThread from './components/ChatThread';
import ChatsScreen from './screens/ChatsScreen';
import ContactsScreen from './screens/ContactsScreen';
import HomeScreen from './screens/HomeScreen';
import SettingsScreen from './screens/SettingsScreen';
import { colors } from './theme';

const initialPreferences = {
  notifications: true,
  messagePreview: true,
  sounds: false,
};

export default function App() {
  const [chats, setChats] = useState(chatData);
  const [activeChatId, setActiveChatId] = useState(null);
  const [section, setSection] = useState('home');
  const [preferences, setPreferences] = useState(initialPreferences);
  const activeChat = chats.find((chat) => chat.id === activeChatId);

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

  const renderSection = () => {
    if (section === 'chats') return <ChatsScreen chats={chats} onOpenChat={openChat} onNavigate={setSection} />;
    if (section === 'contacts') return <ContactsScreen chats={chats} onOpenChat={openChat} />;
    if (section === 'settings') {
      return <SettingsScreen preferences={preferences} onToggle={togglePreference} />;
    }
    return <HomeScreen chats={chats} onOpenChat={openChat} onNavigate={setSection} />;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ExpoStatusBar style="dark" />
      <View style={styles.content}>
        {activeChat ? (
          <ChatThread
            chat={activeChat}
            onBack={() => setActiveChatId(null)}
            onSendMessage={sendMessage}
          />
        ) : (
          <>
            <View style={styles.screen}>{renderSection()}</View>
            <BottomNav activeSection={section} onNavigate={setSection} />
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  content: { flex: 1 },
  screen: { flex: 1 },
});