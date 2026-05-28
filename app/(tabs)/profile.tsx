import { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Switch,
  Image,
  FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withSequence,
  withRepeat,
  interpolate,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '../../store/auth';
import { getPostsByUser, initDb, Post, timeAgo } from '../../store/db';

function IosCard({ children, style }: { children: React.ReactNode; style?: object }) {
  if (Platform.OS === 'ios') {
    return (
      <BlurView intensity={20} tint="dark" style={[styles.iosCard, style]}>
        <View style={styles.iosCardInner}>{children}</View>
      </BlurView>
    );
  }
  return <View style={[styles.androidCard, style]}>{children}</View>;
}

function SettingRow({ icon, label, value, onPress, toggle, iconColor = '#8892a4', danger }: {
  icon: string; label: string; value?: string; onPress?: () => void;
  toggle?: boolean; iconColor?: string; danger?: boolean;
}) {
  const [enabled, setEnabled] = useState(false);
  const scale = useSharedValue(1);

  const press = () => {
    scale.value = withSequence(withTiming(0.96, { duration: 80 }), withSpring(1));
    onPress?.();
  };

  const rowStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={rowStyle}>
      <TouchableOpacity style={styles.settingRow} onPress={press} activeOpacity={0.7}>
        <View style={[styles.settingIcon, { backgroundColor: iconColor + '22' }]}>
          <Ionicons name={icon as any} size={18} color={iconColor} />
        </View>
        <Text style={[styles.settingLabel, danger && { color: '#e94560' }]}>{label}</Text>
        <View style={styles.settingRight}>
          {toggle ? (
            <Switch value={enabled} onValueChange={setEnabled}
              trackColor={{ false: 'rgba(255,255,255,0.15)', true: '#e94560' }} thumbColor="white" />
          ) : value ? (
            <Text style={styles.settingValue}>{value}</Text>
          ) : (
            <Ionicons name="chevron-forward" size={16} color="#8892a4" />
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

function PostThumb({ post }: { post: Post }) {
  if (post.imageUri) {
    return <Image source={{ uri: post.imageUri }} style={styles.postThumb} resizeMode="cover" />;
  }
  return (
    <View style={[styles.postThumb, styles.postThumbText]}>
      <Text style={styles.postThumbTextContent} numberOfLines={4}>{post.text}</Text>
      <Text style={styles.postThumbTime}>{timeAgo(post.createdAt)}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { currentUser, logout } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);

  const displayName = currentUser?.name || 'Пользователь';
  const displayEmail = currentUser?.email || '—';
  const initials = displayName.split(' ').map((w) => w[0]?.toUpperCase() ?? '').slice(0, 2).join('');

  const avatarScale = useSharedValue(0);
  const avatarRing = useSharedValue(0);
  const heroOpacity = useSharedValue(0);
  const heroTranslateY = useSharedValue(16);
  const cardOpacity = useSharedValue(0);

  useEffect(() => {
    avatarScale.value = withDelay(100, withSpring(1, { damping: 14 }));
    avatarRing.value = withDelay(600, withRepeat(
      withSequence(withTiming(1, { duration: 1400 }), withTiming(0, { duration: 1400 })),
      -1, true
    ));
    heroOpacity.value = withDelay(200, withTiming(1, { duration: 500 }));
    heroTranslateY.value = withDelay(200, withTiming(0, { duration: 400 }));
    cardOpacity.value = withDelay(400, withTiming(1, { duration: 500 }));
  }, []);

  useFocusEffect(useCallback(() => {
    if (currentUser?.email) {
      initDb().then(() => getPostsByUser(currentUser.email).then(setPosts));
    }
  }, [currentUser?.email]));

  const avatarStyle = useAnimatedStyle(() => ({ transform: [{ scale: avatarScale.value }] }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: interpolate(avatarRing.value, [0, 1], [0.3, 0.85]),
    transform: [{ scale: interpolate(avatarRing.value, [0, 1], [1, 1.14]) }],
  }));
  const heroStyle = useAnimatedStyle(() => ({
    opacity: heroOpacity.value,
    transform: [{ translateY: heroTranslateY.value }],
  }));
  const cardStyle = useAnimatedStyle(() => ({ opacity: cardOpacity.value }));

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LinearGradient colors={['#1a1a2e', '#16213e', '#0f3460']} style={StyleSheet.absoluteFill} />
      {Platform.OS === 'ios' && (
        <>
          <View style={styles.blob1} />
          <View style={styles.blob2} />
        </>
      )}

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>

        {/* Hero */}
        <Animated.View style={[styles.heroSection, heroStyle]}>
          <View style={styles.avatarContainer}>
            <Animated.View style={[styles.avatarRing, ringStyle]} />
            <Animated.View style={[styles.avatar, avatarStyle]}>
              <LinearGradient colors={['#e94560', '#c23152']} style={styles.avatarGradient}>
                <Text style={styles.avatarInitials}>{initials}</Text>
              </LinearGradient>
            </Animated.View>
          </View>
          <Text style={styles.welcomeLabel}>С возвращением,</Text>
          <Text style={styles.userName}>{displayName}</Text>
          <Text style={styles.userEmail}>{displayEmail}</Text>
          <View style={styles.levelBadge}>
            <LinearGradient colors={['#e94560', '#c23152']} style={styles.levelGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
              <Ionicons name="pulse" size={13} color="white" />
              <Text style={styles.levelText}>Pulse Участник</Text>
            </LinearGradient>
          </View>
        </Animated.View>

        {/* Stats */}
        <Animated.View style={[styles.statsRow, heroStyle]}>
          {[
            { value: String(posts.length), label: 'Постов', icon: '📝' },
            { value: String(posts.reduce((s, p) => s + p.likes, 0)), label: 'Лайков', icon: '❤️' },
            { value: '0', label: 'Читатели', icon: '👥' },
          ].map((stat) => (
            <IosCard key={stat.label} style={styles.statCard}>
              <Text style={styles.statEmoji}>{stat.icon}</Text>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </IosCard>
          ))}
        </Animated.View>

        {/* User posts grid */}
        {posts.length > 0 && (
          <Animated.View style={[cardStyle, { marginBottom: 8 }]}>
            <Text style={styles.sectionTitle}>Мои публикации</Text>
            <View style={styles.postsGrid}>
              {posts.map((post) => (
                <PostThumb key={post.id} post={post} />
              ))}
            </View>
          </Animated.View>
        )}

        {/* Settings */}
        <Animated.View style={cardStyle}>
          <Text style={styles.sectionTitle}>Аккаунт</Text>
          <IosCard>
            <SettingRow icon="person-outline" label="Редактировать профиль" iconColor="#4facfe" />
            <View style={styles.rowDivider} />
            <SettingRow icon="notifications-outline" label="Уведомления" toggle iconColor="#fbbf24" />
            <View style={styles.rowDivider} />
            <SettingRow icon="moon-outline" label="Тёмная тема" toggle iconColor="#a78bfa" />
          </IosCard>

          <Text style={styles.sectionTitle}>Прочее</Text>
          <IosCard>
            <SettingRow icon="shield-checkmark-outline" label="Политика конфиденциальности" iconColor="#8892a4" />
            <View style={styles.rowDivider} />
            <SettingRow icon="help-circle-outline" label="Помощь и поддержка" iconColor="#8892a4" />
            <View style={styles.rowDivider} />
            <SettingRow
              icon="log-out-outline"
              label="Выйти"
              danger
              iconColor="#e94560"
              onPress={async () => { await logout(); router.replace('/(auth)/login'); }}
            />
          </IosCard>
        </Animated.View>

        {Platform.OS === 'ios' && (
          <BlurView intensity={10} tint="dark" style={styles.versionBadge}>
            <Text style={styles.versionText}>Pulse v1.0.0 · iOS</Text>
          </BlurView>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  blob1: { position: 'absolute', width: 250, height: 250, borderRadius: 125, backgroundColor: '#e94560', opacity: 0.07, top: -80, right: -80 },
  blob2: { position: 'absolute', width: 200, height: 200, borderRadius: 100, backgroundColor: '#4facfe', opacity: 0.05, top: 200, left: -80 },
  heroSection: { alignItems: 'center', paddingVertical: 28, paddingHorizontal: 24 },
  avatarContainer: { marginBottom: 14, position: 'relative', alignItems: 'center', justifyContent: 'center' },
  avatarRing: { position: 'absolute', width: 100, height: 100, borderRadius: 50, borderWidth: 2, borderColor: '#e94560' },
  avatar: { width: 84, height: 84, borderRadius: 42, overflow: 'hidden' },
  avatarGradient: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  avatarInitials: { fontSize: 30, fontWeight: '800', color: 'white' },
  welcomeLabel: { fontSize: 14, color: '#8892a4', marginTop: 4 },
  userName: { fontSize: 24, fontWeight: '800', color: 'white', marginTop: 2 },
  userEmail: { fontSize: 13, color: '#8892a4', marginTop: 4 },
  levelBadge: { marginTop: 10, borderRadius: 20, overflow: 'hidden' },
  levelGradient: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 7 },
  levelText: { color: 'white', fontSize: 13, fontWeight: '700' },
  statsRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 12, marginBottom: 20 },
  statCard: { flex: 1 },
  statEmoji: { fontSize: 18, marginBottom: 5 },
  statValue: { fontSize: 20, fontWeight: '800', color: 'white' },
  statLabel: { fontSize: 11, color: '#8892a4', marginTop: 2 },
  iosCard: { borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', marginHorizontal: 20, marginBottom: 0 },
  iosCardInner: { padding: 6 },
  androidCard: { backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', marginHorizontal: 20, marginBottom: 0, padding: 6 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: '#8892a4', textTransform: 'uppercase', letterSpacing: 1, marginHorizontal: 24, marginTop: 18, marginBottom: 8 },
  postsGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 8 },
  postThumb: { width: '31%', aspectRatio: 1, borderRadius: 12, overflow: 'hidden' },
  postThumbText: { backgroundColor: 'rgba(255,255,255,0.07)', padding: 8, justifyContent: 'space-between', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  postThumbTextContent: { fontSize: 11, color: 'white', lineHeight: 15 },
  postThumbTime: { fontSize: 10, color: '#8892a4', marginTop: 4 },
  settingRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, gap: 14 },
  settingIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  settingLabel: { flex: 1, fontSize: 15, color: 'white', fontWeight: '500' },
  settingRight: { alignItems: 'flex-end' },
  settingValue: { fontSize: 14, color: '#8892a4' },
  rowDivider: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.08)', marginLeft: 62 },
  versionBadge: { alignSelf: 'center', marginTop: 20, borderRadius: 20, overflow: 'hidden', paddingHorizontal: 16, paddingVertical: 8 },
  versionText: { color: '#8892a4', fontSize: 12 },
});
