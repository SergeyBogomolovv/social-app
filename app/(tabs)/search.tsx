import { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Image,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../store/auth';
import { searchPosts, getAllPosts, initDb, Post, timeAgo } from '../../store/db';

function Avatar({ name, size = 34 }: { name: string; size?: number }) {
  const initials = name.split(' ').map((w) => w[0]?.toUpperCase() ?? '').slice(0, 2).join('');
  const hue = name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: `hsl(${hue},55%,40%)`, alignItems: 'center', justifyContent: 'center' }]}>
      <Text style={{ color: 'white', fontWeight: '700', fontSize: size * 0.38 }}>{initials}</Text>
    </View>
  );
}

function SearchResultCard({ post }: { post: Post }) {
  const opacity = useSharedValue(0);
  useEffect(() => { opacity.value = withTiming(1, { duration: 300 }); }, []);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View style={[styles.resultCard, style]}>
      <View style={styles.resultHeader}>
        <Avatar name={post.userName} />
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.resultAuthor}>{post.userName}</Text>
          <Text style={styles.resultTime}>{timeAgo(post.createdAt)}</Text>
        </View>
        {post.imageUri && <Ionicons name="image-outline" size={16} color="#8892a4" />}
      </View>
      <Text style={styles.resultText} numberOfLines={2}>{post.text}</Text>
      {post.imageUri && (
        <Image source={{ uri: post.imageUri }} style={styles.resultThumb} resizeMode="cover" />
      )}
    </Animated.View>
  );
}

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const { currentUser } = useAuth();
  const [query, setQuery] = useState('');
  const [posts, setPosts] = useState<Post[]>([]);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    initDb().then(() => loadAll());
  }, []);

  const loadAll = async () => {
    const data = await getAllPosts(currentUser?.email ?? '');
    setPosts(data);
  };

  const handleSearch = async (text: string) => {
    setQuery(text);
    if (text.trim().length === 0) {
      loadAll();
    } else {
      const results = await searchPosts(text, currentUser?.email ?? '');
      setPosts(results);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LinearGradient colors={['#1a1a2e', '#16213e']} style={StyleSheet.absoluteFill} />

      <View style={styles.header}>
        <Text style={styles.title}>Поиск</Text>
      </View>

      <View style={[styles.searchBar, focused && styles.searchBarFocused]}>
        <Ionicons name="search" size={18} color={focused ? '#e94560' : '#8892a4'} />
        <TextInput
          style={styles.searchInput}
          placeholder="Поиск постов и авторов..."
          placeholderTextColor="#8892a4"
          value={query}
          onChangeText={handleSearch}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoCapitalize="none"
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => handleSearch('')}>
            <Ionicons name="close-circle" size={18} color="#8892a4" />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={posts}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 100, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          posts.length > 0 ? (
            <Text style={styles.resultsCount}>
              {query ? `Найдено: ${posts.length}` : `Все посты: ${posts.length}`}
            </Text>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name={query ? 'search-outline' : 'newspaper-outline'} size={50} color="#8892a4" />
            <Text style={styles.emptyText}>
              {query ? `Ничего не найдено по «${query}»` : 'Постов ещё нет'}
            </Text>
          </View>
        }
        renderItem={({ item }) => <SearchResultCard post={item} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 20, paddingVertical: 12 },
  title: { fontSize: 28, fontWeight: '800', color: 'white' },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  searchBarFocused: { borderColor: '#e94560', backgroundColor: 'rgba(233,69,96,0.06)' },
  searchInput: { flex: 1, color: 'white', fontSize: 15 },
  resultsCount: { fontSize: 13, color: '#8892a4', marginBottom: 10, fontWeight: '600' },
  resultCard: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  resultHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  resultAuthor: { fontSize: 14, fontWeight: '700', color: 'white' },
  resultTime: { fontSize: 12, color: '#8892a4', marginTop: 1 },
  resultText: { fontSize: 14, color: 'rgba(255,255,255,0.8)', lineHeight: 20 },
  resultThumb: { width: '100%', height: 140, borderRadius: 10, marginTop: 10 },
  empty: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 15, color: '#8892a4', textAlign: 'center' },
});
