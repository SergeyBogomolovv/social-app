import { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Image,
  RefreshControl,
  Platform,
  Share,
  Alert,
} from 'react-native';
import * as Sharing from 'expo-sharing';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../store/auth';
import { getAllPosts, toggleLike, timeAgo, initDb, Post } from '../../store/db';

function Avatar({ name, size = 38 }: { name: string; size?: number }) {
  const initials = name.split(' ').map((w) => w[0]?.toUpperCase() ?? '').slice(0, 2).join('');
  const hue = name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: `hsl(${hue},55%,40%)` }]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.38 }]}>{initials}</Text>
    </View>
  );
}

function PostCard({ post, viewerEmail, onLikeToggle }: {
  post: Post;
  viewerEmail: string;
  onLikeToggle: (id: number, liked: boolean, likes: number) => void;
}) {
  const heartScale = useSharedValue(1);
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 350 });
  }, []);

  const cardStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const heartStyle = useAnimatedStyle(() => ({ transform: [{ scale: heartScale.value }] }));

  const handleLike = async () => {
    heartScale.value = withSequence(
      withTiming(1.4, { duration: 120 }),
      withSpring(1, { damping: 12, stiffness: 200 })
    );
    const result = await toggleLike(post.id, viewerEmail);
    onLikeToggle(post.id, result.liked, result.likes);
  };

  const handleShare = async () => {
    const message = `${post.userName} в Pulse:\n\n${post.text || 'Публикация с фото'}`;
    try {
      if (post.imageUri && await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(post.imageUri, {
          dialogTitle: 'Поделиться публикацией',
          mimeType: 'image/jpeg',
          UTI: 'public.jpeg',
        });
        return;
      }
      await Share.share({ message, url: post.imageUri ?? undefined });
    } catch {
      Alert.alert('Ошибка', 'Не удалось поделиться публикацией');
    }
  };

  return (
    <Animated.View style={[styles.postCard, cardStyle]}>
      <View style={styles.postHeader}>
        <Avatar name={post.userName} />
        <View style={styles.postMeta}>
          <Text style={styles.postAuthor}>{post.userName}</Text>
          <Text style={styles.postTime}>{timeAgo(post.createdAt)}</Text>
        </View>
        <Ionicons name="ellipsis-horizontal" size={18} color="#8892a4" />
      </View>

      {post.text ? <Text style={styles.postText}>{post.text}</Text> : null}

      {post.imageUri ? (
        <Image source={{ uri: post.imageUri }} style={styles.postImage} resizeMode="cover" />
      ) : null}

      <View style={styles.postActions}>
        <TouchableOpacity style={styles.actionBtn} onPress={handleLike} activeOpacity={0.7}>
          <Animated.View style={heartStyle}>
            <Ionicons
              name={post.likedByMe ? 'heart' : 'heart-outline'}
              size={22}
              color={post.likedByMe ? '#e94560' : '#8892a4'}
            />
          </Animated.View>
          <Text style={[styles.actionCount, post.likedByMe && { color: '#e94560' }]}>
            {post.likes}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} activeOpacity={0.7}>
          <Ionicons name="chatbubble-outline" size={20} color="#8892a4" />
          <Text style={styles.actionCount}>0</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} activeOpacity={0.7} onPress={handleShare}>
          <Ionicons name="share-social-outline" size={20} color="#8892a4" />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

export default function FeedScreen() {
  const insets = useSafeAreaInsets();
  const { currentUser } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    await initDb();
    const data = await getAllPosts(currentUser?.email ?? '');
    setPosts(data);
  };

  useFocusEffect(useCallback(() => { load(); }, [currentUser?.email]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleLikeToggle = (id: number, liked: boolean, likes: number) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, likedByMe: liked, likes } : p))
    );
  };

  const Header = () => (
    <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
      {Platform.OS === 'ios'
        ? <BlurView intensity={60} tint="dark" style={StyleSheet.absoluteFill} />
        : <LinearGradient colors={['#1a1a2e', '#16213e']} style={StyleSheet.absoluteFill} />}
      <Text style={styles.logo}>Pulse</Text>
      <TouchableOpacity style={styles.notifBtn}>
        <Ionicons name="notifications-outline" size={22} color="white" />
        <View style={styles.notifDot} />
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#1a1a2e', '#16213e']} style={StyleSheet.absoluteFill} />
      <Header />
      <FlatList
        data={posts}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ paddingTop: insets.top + 60, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#e94560" />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="newspaper-outline" size={52} color="#8892a4" />
            <Text style={styles.emptyTitle}>Лента пустая</Text>
            <Text style={styles.emptyHint}>Создайте первый пост во вкладке «Создать»</Text>
          </View>
        }
        renderItem={({ item }) => (
          <PostCard
            post={item}
            viewerEmail={currentUser?.email ?? ''}
            onLikeToggle={handleLikeToggle}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    overflow: 'hidden',
  },
  logo: { fontSize: 24, fontWeight: '800', color: 'white', letterSpacing: 0.5 },
  notifBtn: { position: 'relative', padding: 4 },
  notifDot: {
    position: 'absolute', top: 4, right: 4,
    width: 7, height: 7, borderRadius: 3.5, backgroundColor: '#e94560',
  },
  postCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 10,
  },
  avatar: { alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: 'white', fontWeight: '700' },
  postMeta: { flex: 1 },
  postAuthor: { fontSize: 14, fontWeight: '700', color: 'white' },
  postTime: { fontSize: 12, color: '#8892a4', marginTop: 1 },
  postText: { fontSize: 15, color: 'rgba(255,255,255,0.9)', paddingHorizontal: 14, paddingBottom: 12, lineHeight: 22 },
  postImage: { width: '100%', height: 240 },
  postActions: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionCount: { fontSize: 13, color: '#8892a4', fontWeight: '600' },
  empty: { alignItems: 'center', paddingTop: 80, gap: 10 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: 'white' },
  emptyHint: { fontSize: 14, color: '#8892a4', textAlign: 'center', paddingHorizontal: 40 },
});
