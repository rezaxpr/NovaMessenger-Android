
import React, { useEffect, useRef, useState } from 'react';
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
  ActivityIndicator,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { io, Socket } from 'socket.io-client';

const API_URL = 'https://desktop-sdv4b5n.tailecdbde.ts.net';

const COLORS = {
  background: '#080B14',
  surface: '#111827',
  surface2: '#182235',
  primary: '#6C8CFF',
  text: '#FFFFFF',
  muted: '#8B96AA',
  border: '#202B40',
  green: '#36C98F',
  red: '#FF6B6B',
};

type User = {
  id: number;
  phone: string;
  displayName: string;
  avatar?: string | null;
};

type ServerMessage = {
  id: number;
  sender_id: number;
  receiver_id: number;
  body: string;
  message_type?: string;
  media_url?: string | null;
  created_at: string;
};

type ChatMessage = {
  id: number;
  text: string;
  sender: 'me' | 'other';
  time: string;
};

type Screen = 'Home' | 'NewChat' | 'Chat';

type Tab = 'Chats' | 'Contacts' | 'Settings';

export default function App() {
  const [token, setToken] = useState('');
  const [me, setMe] = useState<User | null>(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  const [users, setUsers] = useState<User[]>([]);
  const [activeUser, setActiveUser] = useState<User | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [messageText, setMessageText] = useState('');
  const [search, setSearch] = useState('');

  const [screen, setScreen] = useState<Screen>('Home');
  const [activeTab, setActiveTab] = useState<Tab>('Chats');

  const socketRef = useRef<Socket | null>(null);
  const tokenRef = useRef('');

  const request = async (
    path: string,
    method = 'GET',
    body?: unknown,
    authToken?: string,
  ) => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    const currentToken = authToken || tokenRef.current;

    if (currentToken) {
      headers.Authorization = `Bearer ${currentToken}`;
    }

    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    const data = await response.json();

    if (!response.ok || data.ok === false) {
      throw new Error(data.error || `خطای سرور (${response.status})`);
    }

    return data;
  };

  const formatTime = (value?: string) => {
    if (!value) return '';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return '';

    return (
      date.getHours().toString().padStart(2, '0') +
      ':' +
      date.getMinutes().toString().padStart(2, '0')
    );
  };

  const convertMessage = (item: ServerMessage): ChatMessage => ({
    id: item.id,
    text: item.body || '',
    sender: item.sender_id === me?.id ? 'me' : 'other',
    time: formatTime(item.created_at),
  });

  const addMessage = (item: ServerMessage) => {
    if (!me) return;

    const converted: ChatMessage = {
      id: item.id,
      text: item.body || '',
      sender: item.sender_id === me.id ? 'me' : 'other',
      time: formatTime(item.created_at),
    };

    setMessages(previous => {
      if (previous.some(message => message.id === converted.id)) {
        return previous;
      }

      return [...previous, converted];
    });
  };

  const disconnectSocket = () => {
    if (socketRef.current) {
      socketRef.current.removeAllListeners();
      socketRef.current.disconnect();
      socketRef.current = null;
    }
  };

  const connectSocket = (savedToken: string) => {
    disconnectSocket();

    const socket = io(API_URL, {
      auth: {
        token: savedToken,
      },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 2000,
    });

    socket.on('connect', () => {
      setNotice('اتصال لحظه‌ای برقرار شد');
    });

    socket.on('connect_error', () => {
      setNotice('اتصال لحظه‌ای برقرار نیست');
    });

    socket.on('disconnect', () => {
      setNotice('ارتباط با سرور قطع شد');
    });

    socket.on('message:new', (item: ServerMessage) => {
      addMessage(item);
    });

    socket.on('message:sent', (item: ServerMessage) => {
      addMessage(item);
    });

    socket.on('message:deleted', (item: any) => {
      const messageId = Number(item?.id || item?.messageId);

      if (!messageId) return;

      setMessages(previous =>
        previous.filter(message => message.id !== messageId),
      );
    });

    socketRef.current = socket;
  };

  const loadUsers = async () => {
    try {
      const data = await request('/api/users');

      setUsers(
        Array.isArray(data.users) ? data.users : [],
      );
    } catch (e: any) {
      setError(e.message || 'بارگذاری کاربران ناموفق بود');
    }
  };

  const restoreSession = async () => {
    try {
      const savedToken = await AsyncStorage.getItem('nova_token');

      if (!savedToken) {
        setLoading(false);
        return;
      }

      tokenRef.current = savedToken;

      const data = await request(
        '/api/me',
        'GET',
        undefined,
        savedToken,
      );

      setToken(savedToken);
      setMe(data.user);

      connectSocket(savedToken);

      const userData = await request(
        '/api/users',
        'GET',
        undefined,
        savedToken,
      );

      setUsers(
        Array.isArray(userData.users) ? userData.users : [],
      );
    } catch {
      await AsyncStorage.removeItem('nova_token');
      await AsyncStorage.removeItem('nova_user');

      tokenRef.current = '';
      setToken('');
      setMe(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    restoreSession();

    return () => {
      disconnectSocket();
    };
  }, []);

  const sendOtp = async () => {
    setError('');
    setNotice('');

    const cleanPhone = phone.trim();

    if (!/^(\+98|0098|0)?9\d{9}$/.test(cleanPhone)) {
      setError('شماره موبایل ایران را درست وارد کن');
      return;
    }

    setBusy(true);

    try {
      await request('/api/otp/send', 'POST', {
        phone: cleanPhone,
      });

      setOtpSent(true);
      setNotice('کد تأیید ارسال شد');
    } catch (e: any) {
      setError(e.message || 'ارسال کد ناموفق بود');
    } finally {
      setBusy(false);
    }
  };

  const verifyOtp = async () => {
    setError('');
    setNotice('');

    if (!/^\d{6}$/.test(code.trim())) {
      setError('کد تأیید باید ۶ رقم باشد');
      return;
    }

    setBusy(true);

    try {
      const data = await request('/api/otp/verify', 'POST', {
        phone: phone.trim(),
        code: code.trim(),
        displayName: displayName.trim(),
      });

      if (!data.token || !data.user) {
        throw new Error('پاسخ ورود سرور معتبر نیست');
      }

      tokenRef.current = data.token;

      await AsyncStorage.setItem('nova_token', data.token);
      await AsyncStorage.setItem(
        'nova_user',
        JSON.stringify(data.user),
      );

      setToken(data.token);
      setMe(data.user);

      connectSocket(data.token);

      await loadUsers();

      setNotice('با موفقیت وارد Nova شدی');
    } catch (e: any) {
      setError(e.message || 'ورود ناموفق بود');
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    disconnectSocket();

    await AsyncStorage.removeItem('nova_token');
    await AsyncStorage.removeItem('nova_user');

    tokenRef.current = '';

    setToken('');
    setMe(null);
    setUsers([]);
    setMessages([]);
    setActiveUser(null);
    setOtpSent(false);
    setCode('');
    setPhone('');
    setError('');
    setNotice('');
    setScreen('Home');
  };

  const openChat = async (user: User) => {
    setActiveUser(user);
    setMessages([]);
    setMessageText('');
    setScreen('Chat');
    setError('');

    try {
      const data = await request(`/api/messages/${user.id}`);

      const converted = (data.messages || []).map(
        (item: ServerMessage) => ({
          id: item.id,
          text: item.body || '',
          sender: item.sender_id === me?.id ? 'me' : 'other',
          time: formatTime(item.created_at),
        }),
      );

      setMessages(converted);
    } catch (e: any) {
      setError(e.message || 'بارگذاری پیام‌ها ناموفق بود');
    }
  };

  const sendMessage = async () => {
    const text = messageText.trim();

    if (!text || !activeUser || busy) return;

    setMessageText('');
    setError('');
    setBusy(true);

    try {
      const data = await request('/api/messages', 'POST', {
        receiverId: activeUser.id,
        body: text,
      });

      if (data.message) {
        addMessage(data.message);
      }
    } catch (e: any) {
      setMessageText(text);
      setError(e.message || 'ارسال پیام ناموفق بود');
    } finally {
      setBusy(false);
    }
  };

  const renderHeader = (title: string, back = false) => (
    <View style={styles.header}>
      <View style={styles.headerLeft}>
        {back && (
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              setScreen('Home');
              setError('');
            }}
          >
            <Text style={styles.backText}>‹</Text>
          </TouchableOpacity>
        )}

        <View>
          <Text style={styles.headerTitle}>{title}</Text>
          <Text style={styles.headerSubtitle}>
            {notice || 'Simple. Private. Nova.'}
          </Text>
        </View>
      </View>

      {!back && (
        <View style={styles.logo}>
          <Text style={styles.logoText}>N</Text>
        </View>
      )}
    </View>
  );

  const renderLogin = () => (
    <KeyboardAvoidingView
      style={styles.loginContainer}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.loginLogo}>
        <Text style={styles.loginLogoText}>N</Text>
      </View>

      <Text style={styles.loginTitle}>Nova Messenger</Text>
      <Text style={styles.loginSubtitle}>
        ورود به حساب کاربری
      </Text>

      {!otpSent ? (
        <>
          <Text style={styles.fieldLabel}>شماره موبایل</Text>

          <TextInput
            style={styles.loginInput}
            placeholder="09123456789"
            placeholderTextColor={COLORS.muted}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            editable={!busy}
          />

          <Text style={styles.fieldLabel}>نام نمایشی (اختیاری)</Text>

          <TextInput
            style={styles.loginInput}
            placeholder="نام شما"
            placeholderTextColor={COLORS.muted}
            value={displayName}
            onChangeText={setDisplayName}
            editable={!busy}
          />

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={sendOtp}
            disabled={busy}
          >
            {busy ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>
                ارسال کد تأیید
              </Text>
            )}
          </TouchableOpacity>
        </>
      ) : (
        <>
          <Text style={styles.fieldLabel}>کد ۶ رقمی پیامک‌شده</Text>

          <TextInput
            style={styles.loginInput}
            placeholder="123456"
            placeholderTextColor={COLORS.muted}
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
            maxLength={6}
            editable={!busy}
          />

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={verifyOtp}
            disabled={busy}
          >
            {busy ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>
                تأیید و ورود
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setOtpSent(false);
              setCode('');
              setError('');
            }}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>
              تغییر شماره موبایل
            </Text>
          </TouchableOpacity>
        </>
      )}

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {notice ? <Text style={styles.successText}>{notice}</Text> : null}

      <Text style={styles.footerText}>
        ارتباط با سرور رسمی Nova
      </Text>
    </KeyboardAvoidingView>
  );

  const renderUserItem = (user: User) => (
    <TouchableOpacity
      key={user.id}
      style={styles.userItem}
      onPress={() => openChat(user)}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {(user.displayName || 'N').charAt(0)}
        </Text>
      </View>

      <View style={styles.userInfo}>
        <Text style={styles.userName}>
          {user.displayName || 'کاربر Nova'}
        </Text>

        <Text style={styles.userPhone}>
          {user.phone}
        </Text>
      </View>

      <Text style={styles.arrow}>‹</Text>
    </TouchableOpacity>
  );

  const renderUsers = () => {
    const filtered = users.filter(user => {
      const value = search.toLowerCase();

      return (
        (user.displayName || '').toLowerCase().includes(value) ||
        (user.phone || '').includes(value)
      );
    });

    return (
      <>
        {renderHeader(
          activeTab === 'Contacts' ? 'مخاطبین Nova' : 'گفتگوها',
        )}

        <View style={styles.searchBox}>
          <TextInput
            style={styles.searchInput}
            placeholder="جستجوی کاربران..."
            placeholderTextColor={COLORS.muted}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        <View style={styles.listActions}>
          <Text style={styles.sectionTitle}>
            کاربران ثبت‌نام‌شده
          </Text>

          <TouchableOpacity onPress={loadUsers}>
            <Text style={styles.refreshText}>به‌روزرسانی</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          {filtered.length > 0 ? (
            filtered.map(renderUserItem)
          ) : (
            <View style={styles.emptyArea}>
              <Text style={styles.emptyIcon}>✦</Text>
              <Text style={styles.emptyTitle}>
                کاربری پیدا نشد
              </Text>
              <Text style={styles.emptyText}>
                هنوز کاربر دیگری در Nova پیدا نشده است.
              </Text>
            </View>
          )}
        </ScrollView>
      </>
    );
  };

  const renderNewChat = () => (
    <>
      {renderHeader('گفتگوی جدید', true)}

      <ScrollView style={styles.content}>
        <Text style={styles.sectionTitle}>
          انتخاب کاربر
        </Text>

        {users.length > 0 ? (
          users.map(renderUserItem)
        ) : (
          <View style={styles.emptyArea}>
            <Text style={styles.emptyTitle}>
              کاربر دیگری وجود ندارد
            </Text>
          </View>
        )}
      </ScrollView>
    </>
  );

  const renderChat = () => (
    <KeyboardAvoidingView
      style={styles.chatScreen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {renderHeader(
        activeUser?.displayName || 'گفتگو',
        true,
      )}

      <ScrollView
        style={styles.messagesArea}
        contentContainerStyle={styles.messagesContent}
        keyboardShouldPersistTaps="handled"
      >
        {messages.length === 0 ? (
          <View style={styles.emptyArea}>
            <Text style={styles.emptyTitle}>
              شروع گفتگوی جدید
            </Text>
            <Text style={styles.emptyText}>
              اولین پیام را برای این کاربر بفرست.
            </Text>
          </View>
        ) : (
          messages.map(message => (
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
                <Text style={styles.messageText}>
                  {message.text}
                </Text>

                <Text style={styles.messageTime}>
                  {message.time}
                </Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {error ? (
        <Text style={styles.chatError}>{error}</Text>
      ) : null}

      <View style={styles.inputArea}>
        <TextInput
          style={styles.messageInput}
          placeholder="پیام خود را بنویس..."
          placeholderTextColor={COLORS.muted}
          value={messageText}
          onChangeText={setMessageText}
          multiline
          maxLength={10000}
        />

        <TouchableOpacity
          style={styles.sendButton}
          onPress={sendMessage}
          disabled={busy || !messageText.trim()}
        >
          {busy ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.sendButtonText}>➤</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );

  const renderSettings = () => (
    <>
      {renderHeader('تنظیمات')}

      <ScrollView style={styles.content}>
        <View style={styles.settingsProfile}>
          <View style={styles.largeAvatar}>
            <Text style={styles.largeAvatarText}>
              {(me?.displayName || 'N').charAt(0)}
            </Text>
          </View>

          <Text style={styles.settingsName}>
            {me?.displayName || 'کاربر Nova'}
          </Text>

          <Text style={styles.settingsSubtitle}>
            {me?.phone}
          </Text>

          <Text style={styles.settingsSubtitle}>
            شناسه کاربری: {me?.id}
          </Text>
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>وضعیت حساب</Text>
          <Text style={styles.infoText}>
            حساب شما به سرور اصلی Nova متصل است.
          </Text>
          <Text style={styles.infoText}>
            ورود تا ۳۰ روز اعتبار دارد.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={logout}
        >
          <Text style={styles.logoutText}>
            خروج از حساب کاربری
          </Text>
        </TouchableOpacity>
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
          setSearch('');
        }}
      >
        <Text
          style={[
            styles.navIcon,
            activeTab === 'Chats' && styles.activeNavText,
          ]}
        >
          ◉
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
          setSearch('');
        }}
      >
        <Text
          style={[
            styles.navIcon,
            activeTab === 'Contacts' && styles.activeNavText,
          ]}
        >
          ♧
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

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        <View style={styles.loadingArea}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>
            در حال اتصال به Nova...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!token || !me) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" />
        {renderLogin()}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {screen === 'Chat' ? (
        renderChat()
      ) : screen === 'NewChat' ? (
        renderNewChat()
      ) : (
        <View style={styles.mainContent}>
          {activeTab === 'Settings'
            ? renderSettings()
            : renderUsers()}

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
    minHeight: 76,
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
    fontSize: 22,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4,
  },
  logo: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  backButton: {
    marginRight: 14,
    width: 38,
    height: 38,
    borderRadius: 20,
    backgroundColor: COLORS.surface2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    color: COLORS.text,
    fontSize: 30,
  },
  loginContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  loginLogo: {
    width: 76,
    height: 76,
    borderRadius: 40,
    backgroundColor: COLORS.primary,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  loginLogoText: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: 'bold',
  },
  loginTitle: {
    color: COLORS.text,
    fontSize: 25,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  loginSubtitle: {
    color: COLORS.muted,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 32,
  },
  fieldLabel: {
    color: COLORS.text,
    fontSize: 13,
    marginBottom: 9,
    marginTop: 15,
    textAlign: 'right',
  },
  loginInput: {
    height: 52,
    borderRadius: 13,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 15,
    color: COLORS.text,
    fontSize: 15,
    textAlign: 'right',
  },
  primaryButton: {
    height: 52,
    borderRadius: 13,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 25,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  secondaryButton: {
    alignItems: 'center',
    padding: 16,
  },
  secondaryButtonText: {
    color: COLORS.primary,
    fontSize: 13,
  },
  errorText: {
    color: COLORS.red,
    textAlign: 'center',
    marginTop: 15,
    fontSize: 12,
  },
  successText: {
    color: COLORS.green,
    textAlign: 'center',
    marginTop: 12,
    fontSize: 12,
  },
  footerText: {
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 35,
    fontSize: 11,
  },
  searchBox: {
    height: 48,
    marginHorizontal: 18,
    marginTop: 16,
    marginBottom: 5,
    borderRadius: 13,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  searchInput: {
    color: COLORS.text,
    fontSize: 14,
    textAlign: 'right',
  },
  listActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  sectionTitle: {
    color: COLORS.muted,
    fontSize: 13,
  },
  refreshText: {
    color: COLORS.primary,
    fontSize: 12,
  },
  content: {
    flex: 1,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  avatar: {
    width: 49,
    height: 49,
    borderRadius: 25,
    backgroundColor: '#26365F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#AFC0FF',
    fontSize: 22,
    fontWeight: 'bold',
  },
  userInfo: {
    flex: 1,
    marginLeft: 13,
  },
  userName: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: 'bold',
    textAlign: 'left',
  },
  userPhone: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 5,
    textAlign: 'left',
  },
  arrow: {
    color: COLORS.muted,
    fontSize: 27,
  },
  emptyArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingVertical: 45,
  },
  emptyIcon: {
    color: COLORS.primary,
    fontSize: 42,
    marginBottom: 14,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 17,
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
    flexGrow: 1,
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
  chatError: {
    color: COLORS.red,
    textAlign: 'center',
    padding: 8,
    fontSize: 11,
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
    marginTop: 7,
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
    marginBottom: 10,
  },
  infoText: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 23,
  },
  logoutButton: {
    marginHorizontal: 20,
    marginTop: 12,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#42232B',
    alignItems: 'center',
  },
  logoutText: {
    color: '#FF8B8B',
    fontSize: 14,
    fontWeight: 'bold',
  },
  loadingArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: COLORS.muted,
    marginTop: 15,
    fontSize: 13,
  },
});
