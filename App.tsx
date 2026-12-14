
import React, { useState } from 'react';
import {
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

type Tab = 'Chats' | 'Contacts' | 'Settings';
type Screen = 'Home' | 'NewChat' | 'Chat';

type Message = {
  id: number;
  text: string;
  sender: 'me' | 'other';
  time: string;
};

const COLORS = {
  background: '#080B14',
  surface: '#111827',
  surface2: '#182235',
  primary: '#6C8CFF',
  text: '#FFFFFF',
  muted: '#8B96AA',
  border: '#202B40',
  green: '#36C98F',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('Chats');
  const [screen, setScreen] = useState<Screen>('Home');
  const [activeChat, setActiveChat] = useState('Nova AI');
  const [search, setSearch] = useState('');
  const [messageText, setMessageText] = useState('');

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      text: 'سلام! به Nova خوش آمدی. چطور می‌توانم کمکت کنم؟',
      sender: 'other',
      time: '17:00',
    },
  ]);

  const openChat = (name: string) => {
    setActiveChat(name);
    setScreen('Chat');
    setActiveTab('Chats');
  };

  const sendMessage = () => {
    const text = messageText.trim();

    if (!text) {
      return;
    }

    const now = new Date();
    const time =
      now.getHours().toString().padStart(2, '0') +
      ':' +
      now.getMinutes().toString().padStart(2, '0');

    const newMessage: Message = {
      id: Date.now(),
      text,
      sender: 'me',
      time,
    };

    setMessages(previous => [...previous, newMessage]);
    setMessageText('');
  };

  const renderHeader = (title: string, showBack = false) => (
    <View style={styles.header}>
      <View style={styles.headerLeft}>
        {showBack && (
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setScreen('Home')}
          >
            <Text style={styles.backText}>‹</Text>
          </TouchableOpacity>
        )}

        <View>
          <Text style={styles.headerTitle}>{title}</Text>
          <Text style={styles.headerSubtitle}>
            {showBack ? 'Nova Messenger' : 'Simple. Private. Nova.'}
          </Text>
        </View>
      </View>

      {!showBack && (
        <TouchableOpacity
          style={styles.profileButton}
          onPress={() => setActiveTab('Settings')}
        >
          <Text style={styles.profileText}>N</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const renderChatList = () => (
    <>
      {renderHeader('Nova')}

      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="جستجوی گفتگوها..."
          placeholderTextColor={COLORS.muted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <ScrollView
        style={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {'Nova AI'.toLowerCase().includes(search.toLowerCase()) && (
          <TouchableOpacity
            style={styles.chatItem}
            onPress={() => openChat('Nova AI')}
          >
            <View style={styles.aiAvatar}>
              <Text style={styles.aiAvatarText}>✦</Text>
            </View>

            <View style={styles.chatInfo}>
              <Text style={styles.chatName}>Nova AI</Text>
              <Text style={styles.chatPreview}>
                سلام! چطور می‌توانم کمکت کنم؟
              </Text>
            </View>

            <View style={styles.chatMeta}>
              <Text style={styles.chatTime}>17:00</Text>
              <View style={styles.onlineDot} />
            </View>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.newChatItem}
          onPress={() => setScreen('NewChat')}
        >
          <View style={styles.newChatIcon}>
            <Text style={styles.newChatIconText}>+</Text>
          </View>

          <View>
            <Text style={styles.newChatTitle}>گفتگوی جدید</Text>
            <Text style={styles.chatPreview}>
              شروع یک گفتگوی تازه
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.emptyArea}>
          <Text style={styles.emptyIcon}>✦</Text>
          <Text style={styles.emptyTitle}>به Nova خوش آمدی</Text>
          <Text style={styles.emptyText}>
            گفتگوهای تو اینجا نمایش داده می‌شوند.
          </Text>
        </View>
      </ScrollView>
    </>
  );

  const renderNewChat = () => (
    <>
      {renderHeader('گفتگوی جدید', true)}

      <ScrollView style={styles.content}>
        <Text style={styles.sectionTitle}>شروع گفتگو</Text>

        <TouchableOpacity
          style={styles.chatItem}
          onPress={() => openChat('Nova AI')}
        >
          <View style={styles.aiAvatar}>
            <Text style={styles.aiAvatarText}>✦</Text>
          </View>

          <View style={styles.chatInfo}>
            <Text style={styles.chatName}>Nova AI</Text>
            <Text style={styles.chatPreview}>
              دستیار هوشمند Nova
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>مخاطبین Nova</Text>
          <Text style={styles.infoText}>
            پس از اتصال حساب کاربری و سرور، مخاطبین اینجا نمایش داده می‌شوند.
          </Text>
        </View>
      </ScrollView>
    </>
  );

  const renderChat = () => (
    <KeyboardAvoidingView
      style={styles.chatScreen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
    >
      {renderHeader(activeChat, true)}

      <ScrollView
        style={styles.messagesArea}
        contentContainerStyle={styles.messagesContent}
        keyboardShouldPersistTaps="handled"
      >
        {messages.map(message => (
          <View
            key={message.id}
            style={[
              styles.messageRow,
              message.sender === 'me'
                ? styles.myMessageRow
                : styles.otherMessageRow,
            ]}
          >
            <View
              style={[
                styles.messageBubble,
                message.sender === 'me'
                  ? styles.myMessage
                  : styles.otherMessage,
              ]}
            >
              <Text style={styles.messageText}>{message.text}</Text>
              <Text style={styles.messageTime}>{message.time}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={styles.inputArea}>
        <TextInput
          style={styles.messageInput}
          placeholder="پیام خود را بنویس..."
          placeholderTextColor={COLORS.muted}
          value={messageText}
          onChangeText={setMessageText}
          multiline
        />

        <TouchableOpacity
          style={styles.sendButton}
          onPress={sendMessage}
        >
          <Text style={styles.sendButtonText}>➤</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );

  const renderContacts = () => (
    <>
      {renderHeader('مخاطبین')}

      <View style={styles.emptyArea}>
        <Text style={styles.emptyIcon}>♟</Text>
        <Text style={styles.emptyTitle}>مخاطبی وجود ندارد</Text>
        <Text style={styles.emptyText}>
          مخاطبین پس از اتصال به حساب کاربری نمایش داده می‌شوند.
        </Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => setScreen('NewChat')}
        >
          <Text style={styles.primaryButtonText}>
            شروع گفتگوی جدید
          </Text>
        </TouchableOpacity>
      </View>
    </>
  );

  const renderSettings = () => (
    <>
      {renderHeader('تنظیمات')}

      <ScrollView style={styles.content}>
        <View style={styles.settingsProfile}>
          <View style={styles.largeAvatar}>
            <Text style={styles.largeAvatarText}>N</Text>
          </View>

          <Text style={styles.settingsName}>Nova User</Text>
          <Text style={styles.settingsSubtitle}>
            حساب کاربری Nova
          </Text>
        </View>

        <Text style={styles.sectionTitle}>عمومی</Text>

        {[
          ['حساب کاربری', 'مدیریت حساب Nova'],
          ['حریم خصوصی', 'تنظیمات امنیت و حریم خصوصی'],
          ['اعلان‌ها', 'مدیریت اعلان‌ها'],
          ['درباره Nova', 'نسخه 1.0.0'],
        ].map((item, index) => (
          <View key={index} style={styles.settingItem}>
            <View>
              <Text style={styles.settingTitle}>{item[0]}</Text>
              <Text style={styles.settingDescription}>
                {item[1]}
              </Text>
            </View>
            <Text style={styles.settingArrow}>›</Text>
          </View>
        ))}
      </ScrollView>
    </>
  );

  const renderBottomNav = () => (
    <View style={styles.bottomNav}>
      <TouchableOpacity
        style={styles.navItem}
        onPress={() => {
          setActiveTab('Chats');
          setScreen('Home');
        }}
      >
        <Text
          style={[
            styles.navIcon,
            activeTab === 'Chats' && styles.activeNavText,
          ]}
        >
          ●
        </Text>
        <Text
          style={[
            styles.navLabel,
            activeTab === 'Chats' && styles.activeNavText,
          ]}
        >
          گفتگوها
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.navItem}
        onPress={() => {
          setActiveTab('Contacts');
          setScreen('Home');
        }}
      >
        <Text
          style={[
            styles.navIcon,
            activeTab === 'Contacts' && styles.activeNavText,
          ]}
        >
          ♟
        </Text>
        <Text
          style={[
            styles.navLabel,
            activeTab === 'Contacts' && styles.activeNavText,
          ]}
        >
          مخاطبین
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.navItem}
        onPress={() => {
          setActiveTab('Settings');
          setScreen('Home');
        }}
      >
        <Text
          style={[
            styles.navIcon,
            activeTab === 'Settings' && styles.activeNavText,
          ]}
        >
          ⚙
        </Text>
        <Text
          style={[
            styles.navLabel,
            activeTab === 'Settings' && styles.activeNavText,
          ]}
        >
          تنظیمات
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {screen === 'Chat' ? (
        renderChat()
      ) : screen === 'NewChat' ? (
        renderNewChat()
      ) : (
        <View style={styles.mainContent}>
          {activeTab === 'Chats'
            ? renderChatList()
            : activeTab === 'Contacts'
              ? renderContacts()
              : renderSettings()}

          {renderBottomNav()}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  mainContent: {
    flex: 1,
  },

  header: {
    height: 76,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  headerTitle: {
    color: COLORS.text,
    fontSize: 23,
    fontWeight: 'bold',
  },

  headerSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 3,
  },

  profileButton: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  profileText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },

  backButton: {
    marginRight: 15,
    width: 38,
    height: 38,
    borderRadius: 20,
    backgroundColor: COLORS.surface2,
    alignItems: 'center',
    justifyContent: 'center',
  },

  backText: {
    color: COLORS.text,
    fontSize: 32,
    lineHeight: 35,
  },

  searchBox: {
    height: 48,
    marginHorizontal: 18,
    marginTop: 16,
    marginBottom: 10,
    borderRadius: 13,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },

  searchIcon: {
    color: COLORS.muted,
    fontSize: 25,
    marginRight: 10,
  },

  searchInput: {
    flex: 1,
    color: COLORS.text,
    fontSize: 14,
    textAlign: 'right',
  },

  content: {
    flex: 1,
  },

  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  aiAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#26365F',
    alignItems: 'center',
    justifyContent: 'center',
  },

  aiAvatarText: {
    color: '#91AAFF',
    fontSize: 27,
  },

  chatInfo: {
    flex: 1,
    marginLeft: 13,
  },

  chatName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: 'bold',
    textAlign: 'left',
  },

  chatPreview: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 6,
    textAlign: 'left',
  },

  chatMeta: {
    alignItems: 'flex-end',
  },

  chatTime: {
    color: COLORS.muted,
    fontSize: 10,
  },

  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 5,
    backgroundColor: COLORS.green,
    marginTop: 10,
  },

  newChatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  newChatIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.surface2,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },

  newChatIconText: {
    color: COLORS.primary,
    fontSize: 29,
  },

  newChatTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: 'bold',
  },

  emptyArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 35,
  },

  emptyIcon: {
    color: COLORS.primary,
    fontSize: 45,
    marginBottom: 15,
  },

  emptyTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 9,
  },

  emptyText: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 22,
  },

  bottomNav: {
    height: 67,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
  },

  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  navIcon: {
    color: COLORS.muted,
    fontSize: 20,
    marginBottom: 4,
  },

  navLabel: {
    color: COLORS.muted,
    fontSize: 11,
  },

  activeNavText: {
    color: COLORS.primary,
  },

  chatScreen: {
    flex: 1,
  },

  messagesArea: {
    flex: 1,
  },

  messagesContent: {
    padding: 15,
    paddingBottom: 25,
  },

  messageRow: {
    width: '100%',
    marginBottom: 12,
  },

  myMessageRow: {
    alignItems: 'flex-end',
  },

  otherMessageRow: {
    alignItems: 'flex-start',
  },

  messageBubble: {
    maxWidth: '85%',
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 17,
  },

  myMessage: {
    backgroundColor: '#304A91',
    borderBottomRightRadius: 5,
  },

  otherMessage: {
    backgroundColor: COLORS.surface2,
    borderBottomLeftRadius: 5,
  },

  messageText: {
    color: COLORS.text,
    fontSize: 14,
    lineHeight: 22,
  },

  messageTime: {
    color: '#C0CBE5',
    fontSize: 9,
    marginTop: 6,
    textAlign: 'right',
  },

  inputArea: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.background,
  },

  messageInput: {
    flex: 1,
    minHeight: 45,
    maxHeight: 110,
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    paddingHorizontal: 17,
    paddingVertical: 11,
    color: COLORS.text,
    fontSize: 14,
    textAlign: 'right',
  },

  sendButton: {
    width: 45,
    height: 45,
    borderRadius: 23,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 9,
  },

  sendButtonText: {
    color: '#FFFFFF',
    fontSize: 22,
  },

  infoBox: {
    margin: 20,
    padding: 18,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
  },

  infoTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 9,
  },

  infoText: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 22,
  },

  sectionTitle: {
    color: COLORS.muted,
    fontSize: 13,
    marginHorizontal: 20,
    marginTop: 22,
    marginBottom: 12,
    textAlign: 'left',
  },

  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 12,
    marginTop: 22,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },

  settingsProfile: {
    alignItems: 'center',
    paddingVertical: 30,
  },

  largeAvatar: {
    width: 75,
    height: 75,
    borderRadius: 40,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },

  largeAvatarText: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: 'bold',
  },

  settingsName: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: 'bold',
  },

  settingsSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 5,
  },

  settingItem: {
    minHeight: 68,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  settingTitle: {
    color: COLORS.text,
    fontSize: 14,
    textAlign: 'left',
  },

  settingDescription: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
    textAlign: 'left',
  },

  settingArrow: {
    color: COLORS.muted,
    fontSize: 25,
  },
});
