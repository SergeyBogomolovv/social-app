import { useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';

type Contact = {
  id: string;
  name: string;
  phone: string;
  email: string;
  role: string;
  city: string;
  note: string;
};

const CONTACTS: Contact[] = [
  {
    id: '1',
    name: 'Анна Смирнова',
    phone: '+7 900 111-22-33',
    email: 'anna@pulse.local',
    role: 'Дизайнер',
    city: 'Москва',
    note: 'Отвечает за визуальный стиль публикаций.',
  },
  {
    id: '2',
    name: 'Илья Волков',
    phone: '+7 901 444-55-66',
    email: 'ilya@pulse.local',
    role: 'Фотограф',
    city: 'Санкт-Петербург',
    note: 'Помогает с контентом для галереи.',
  },
  {
    id: '3',
    name: 'Мария Орлова',
    phone: '+7 902 777-88-99',
    email: 'maria@pulse.local',
    role: 'Редактор',
    city: 'Казань',
    note: 'Проверяет тексты перед публикацией.',
  },
  {
    id: '4',
    name: 'Никита Егоров',
    phone: '+7 903 222-10-10',
    email: 'nikita@pulse.local',
    role: 'Разработчик',
    city: 'Екатеринбург',
    note: 'Следит за мобильной версией Pulse.',
  },
];

function initials(name: string) {
  return name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
}

function normalizePhone(phone: string) {
  return phone.replace(/[^\d+]/g, '');
}

export default function ContactsScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(CONTACTS[0].id);
  const [draftMessage, setDraftMessage] = useState('Привет! Пишу из приложения Pulse.');
  const buttonScale = useSharedValue(1);

  const selected = CONTACTS.find((contact) => contact.id === selectedId) ?? CONTACTS[0];
  const isWideLayout = width >= 900;
  const isNarrowLayout = width < 430;
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return CONTACTS;
    return CONTACTS.filter((contact) =>
      [contact.name, contact.phone, contact.email, contact.role, contact.city]
        .some((value) => value.toLowerCase().includes(needle))
    );
  }, [query]);

  const actionStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const animateAction = () => {
    buttonScale.value = withSequence(
      withTiming(0.96, { duration: 80 }),
      withSpring(1, { damping: 12 })
    );
  };

  const sendMessage = async () => {
    animateAction();
    const url = `sms:${normalizePhone(selected.phone)}?body=${encodeURIComponent(draftMessage)}`;
    const canOpen = await Linking.canOpenURL(url);
    if (!canOpen) {
      Alert.alert('Недоступно', 'На этом устройстве нельзя открыть приложение сообщений');
      return;
    }
    await Linking.openURL(url);
  };

  const shareContact = async () => {
    animateAction();
    await Share.share({
      message: `${selected.name}\n${selected.role}, ${selected.city}\n${selected.phone}\n${selected.email}`,
    });
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LinearGradient colors={['#1a1a2e', '#16213e', '#0f3460']} style={StyleSheet.absoluteFill} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 110, gap: 16 }}>
        <View style={styles.header}>
          <Text style={styles.title}>Телефонная книга</Text>
          <Text style={styles.subtitle}>Контакты команды Pulse</Text>
        </View>

        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color="#8892a4" />
          <TextInput
            style={styles.searchInput}
            placeholder="Найти контакт..."
            placeholderTextColor="#8892a4"
            value={query}
            onChangeText={setQuery}
          />
        </View>

        <View style={[styles.content, !isWideLayout && styles.contentStacked]}>
          <View style={[styles.listPane, !isWideLayout && styles.listPaneStacked]}>
            {filtered.map((contact) => {
              const active = contact.id === selected.id;
              return (
                <Pressable
                  key={contact.id}
                  onPress={() => setSelectedId(contact.id)}
                  style={[styles.contactRow, active && styles.contactRowActive]}
                >
                  <View style={[styles.avatar, active && styles.avatarActive]}>
                    <Text style={styles.avatarText}>{initials(contact.name)}</Text>
                  </View>
                  <View style={styles.contactTextBlock}>
                    <Text style={styles.contactName} numberOfLines={1}>{contact.name}</Text>
                    <Text style={styles.contactMeta} numberOfLines={1}>{contact.role}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={active ? '#e94560' : '#8892a4'} />
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.detailPane, !isWideLayout && styles.detailPaneStacked]}>
            <View style={styles.detailTop}>
              <View style={[styles.avatarLarge, isNarrowLayout && styles.avatarLargeNarrow]}>
                <Text style={styles.avatarLargeText}>{initials(selected.name)}</Text>
              </View>
              <View style={styles.detailTitleBlock}>
                <Text style={[styles.detailName, isNarrowLayout && styles.detailNameNarrow]} numberOfLines={2}>
                  {selected.name}
                </Text>
                <Text style={styles.detailRole} numberOfLines={1}>{selected.role} · {selected.city}</Text>
              </View>
            </View>

            <View style={styles.infoGrid}>
              <InfoRow icon="call-outline" label="Телефон" value={selected.phone} />
              <InfoRow icon="mail-outline" label="Email" value={selected.email} />
              <InfoRow icon="document-text-outline" label="Заметка" value={selected.note} />
            </View>

            <Text style={styles.messageLabel}>Сообщение</Text>
            <TextInput
              style={styles.messageInput}
              value={draftMessage}
              onChangeText={setDraftMessage}
              multiline
              placeholder="Текст сообщения"
              placeholderTextColor="#8892a4"
            />

            <Animated.View style={[styles.actionRow, isNarrowLayout && styles.actionRowNarrow, actionStyle]}>
              <Pressable
                style={[styles.actionButton, styles.primaryButton, isNarrowLayout && styles.actionButtonFull]}
                onPress={sendMessage}
              >
                <Ionicons name="chatbubble-ellipses-outline" size={18} color="white" />
                <Text style={styles.primaryButtonText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                  Написать
                </Text>
              </Pressable>
              <Pressable
                style={[styles.actionButton, isNarrowLayout && styles.actionButtonFull]}
                onPress={shareContact}
              >
                <Ionicons name="share-social-outline" size={18} color="#e94560" />
                <Text style={styles.actionButtonText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                  Поделиться
                </Text>
              </Pressable>
            </Animated.View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons name={icon as any} size={17} color="#e94560" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue} selectable>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { gap: 4 },
  title: { color: 'white', fontSize: 28, fontWeight: '800' },
  subtitle: { color: '#8892a4', fontSize: 13, lineHeight: 18 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  searchInput: { flex: 1, color: 'white', fontSize: 15 },
  content: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  contentStacked: { flexDirection: 'column' },
  listPane: { flex: 0.9, gap: 8, alignSelf: 'stretch' },
  listPaneStacked: { flex: 0, width: '100%' },
  detailPane: {
    flex: 1.1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 16,
    gap: 14,
    alignSelf: 'stretch',
  },
  detailPaneStacked: { flex: 0, width: '100%' },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    padding: 11,
  },
  contactRowActive: { borderColor: '#e94560', backgroundColor: 'rgba(233,69,96,0.1)' },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarActive: { backgroundColor: '#e94560' },
  avatarText: { color: 'white', fontWeight: '800', fontSize: 13 },
  contactTextBlock: { flex: 1, minWidth: 0 },
  contactName: { color: 'white', fontWeight: '700', fontSize: 14 },
  contactMeta: { color: '#8892a4', fontSize: 12, marginTop: 2 },
  detailTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  detailTitleBlock: { flex: 1, minWidth: 0 },
  avatarLarge: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#e94560',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLargeNarrow: { width: 54, height: 54, borderRadius: 27 },
  avatarLargeText: { color: 'white', fontSize: 21, fontWeight: '800' },
  detailName: { color: 'white', fontSize: 21, fontWeight: '800' },
  detailNameNarrow: { fontSize: 19 },
  detailRole: { color: '#8892a4', fontSize: 13, marginTop: 3 },
  infoGrid: { gap: 10 },
  infoRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  infoIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(233,69,96,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: { color: '#8892a4', fontSize: 11, textTransform: 'uppercase', fontWeight: '700' },
  infoValue: { color: 'white', fontSize: 14, marginTop: 2, lineHeight: 19 },
  messageLabel: { color: '#8892a4', fontSize: 12, fontWeight: '700', textTransform: 'uppercase' },
  messageInput: {
    minHeight: 82,
    color: 'white',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 12,
    textAlignVertical: 'top',
  },
  actionRow: { flexDirection: 'row', gap: 10 },
  actionRowNarrow: { flexDirection: 'column' },
  actionButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(233,69,96,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  actionButtonFull: { flex: 0, width: '100%' },
  primaryButton: { backgroundColor: '#e94560', borderColor: '#e94560' },
  primaryButtonText: { color: 'white', fontWeight: '800', fontSize: 15 },
  actionButtonText: { color: '#e94560', fontWeight: '800', fontSize: 15 },
});
