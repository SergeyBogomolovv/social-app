import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import { LinearGradient } from 'expo-linear-gradient';
import * as Sharing from 'expo-sharing';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';

type GifItem = {
  id: string;
  title: string;
  tag: string;
  url: string;
};

const GIFS: GifItem[] = [
  {
    id: 'coding',
    title: 'Работа над приложением',
    tag: 'dev',
    url: 'https://media.giphy.com/media/13HgwGsXF0aiGY/giphy.gif',
  },
  {
    id: 'launch',
    title: 'Запуск Pulse',
    tag: 'launch',
    url: 'https://media.giphy.com/media/26tn33aiTi1jkl6H6/giphy.gif',
  },
  {
    id: 'design',
    title: 'Дизайн интерфейса',
    tag: 'ui',
    url: 'https://media.giphy.com/media/3oKIPEqDGUULpEU0aQ/giphy.gif',
  },
  {
    id: 'social',
    title: 'Новая публикация',
    tag: 'social',
    url: 'https://media.giphy.com/media/l0HlBO7eyXzSZkJri/giphy.gif',
  },
];

function gifDirectory() {
  return new Directory(Paths.document, 'pulse-gifs');
}

function gifFile(gif: GifItem) {
  return new File(gifDirectory(), `${gif.id}.gif`);
}

export default function GalleryScreen() {
  const insets = useSafeAreaInsets();
  const [cached, setCached] = useState<Record<string, string>>({});
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState('all');
  const buttonScale = useSharedValue(1);

  const tags = useMemo(() => ['all', ...Array.from(new Set(GIFS.map((gif) => gif.tag)))], []);
  const visibleGifs = selectedTag === 'all' ? GIFS : GIFS.filter((gif) => gif.tag === selectedTag);
  const buttonStyle = useAnimatedStyle(() => ({ transform: [{ scale: buttonScale.value }] }));

  useEffect(() => {
    loadCachedGifs();
  }, []);

  const loadCachedGifs = () => {
    const directory = gifDirectory();
    if (!directory.exists) {
      setCached({});
      return;
    }
    const entries = directory.list();
    const next: Record<string, string> = {};
    entries.forEach((entry) => {
      if (entry instanceof File && entry.extension === '.gif') {
        next[entry.name.replace('.gif', '')] = entry.uri;
      }
    });
    setCached(next);
  };

  const ensureDirectory = () => {
    const directory = gifDirectory();
    directory.create({ idempotent: true, intermediates: true });
    return directory;
  };

  const downloadGif = async (gif: GifItem) => {
    setDownloadingId(gif.id);
    buttonScale.value = withSequence(
      withTiming(0.96, { duration: 80 }),
      withSpring(1, { damping: 12 })
    );

    try {
      ensureDirectory();
      const target = gifFile(gif);
      await File.downloadFileAsync(gif.url, target, { idempotent: true });
      setCached((prev) => ({ ...prev, [gif.id]: target.uri }));
    } catch {
      Alert.alert('Ошибка', 'Не удалось сохранить GIF. Проверьте подключение к интернету.');
    } finally {
      setDownloadingId(null);
    }
  };

  const shareGif = async (gif: GifItem) => {
    try {
      const localUri = cached[gif.id];
      if (localUri && await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(localUri, {
          dialogTitle: gif.title,
          mimeType: 'image/gif',
          UTI: 'com.compuserve.gif',
        });
        return;
      }
      await Share.share({ message: `${gif.title}\n${gif.url}`, url: gif.url });
    } catch {
      Alert.alert('Ошибка', 'Не удалось поделиться GIF');
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <LinearGradient colors={['#1a1a2e', '#16213e', '#0f3460']} style={StyleSheet.absoluteFill} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 110, gap: 16 }}>
        <View style={styles.header}>
          <Text style={styles.title}>GIF-галерея</Text>
          <Text style={styles.subtitle}>Загрузка, кеширование и обмен файлами через Expo FileSystem</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tags}>
          {tags.map((tag) => {
            const active = tag === selectedTag;
            return (
              <Pressable
                key={tag}
                onPress={() => setSelectedTag(tag)}
                style={[styles.tagChip, active && styles.tagChipActive]}
              >
                <Text style={[styles.tagText, active && styles.tagTextActive]}>
                  {tag === 'all' ? 'Все' : `#${tag}`}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.grid}>
          {visibleGifs.map((gif) => {
            const localUri = cached[gif.id];
            const isDownloading = downloadingId === gif.id;
            return (
              <View key={gif.id} style={styles.card}>
                <Image source={{ uri: localUri ?? gif.url }} style={styles.gif} resizeMode="cover" />
                <View style={styles.cardBody}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{gif.title}</Text>
                    <Text style={styles.cardMeta}>{localUri ? 'Сохранено в documentDirectory' : 'Удаленный GIF'}</Text>
                  </View>
                  {localUri ? (
                    <View style={styles.savedBadge}>
                      <Ionicons name="checkmark" size={14} color="#4ade80" />
                    </View>
                  ) : null}
                </View>

                <Animated.View style={[styles.actions, buttonStyle]}>
                  <Pressable
                    style={[styles.actionButton, localUri && styles.actionButtonSaved]}
                    onPress={() => downloadGif(gif)}
                    disabled={isDownloading}
                  >
                    {isDownloading ? (
                      <ActivityIndicator color="#e94560" size="small" />
                    ) : (
                      <Ionicons name={localUri ? 'refresh' : 'download-outline'} size={18} color="#e94560" />
                    )}
                    <Text style={styles.actionText}>{localUri ? 'Обновить' : 'Скачать'}</Text>
                  </Pressable>

                  <Pressable style={styles.shareButton} onPress={() => shareGif(gif)}>
                    <Ionicons name="share-social-outline" size={18} color="white" />
                  </Pressable>
                </Animated.View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { gap: 4 },
  title: { color: 'white', fontSize: 28, fontWeight: '800' },
  subtitle: { color: '#8892a4', fontSize: 13, lineHeight: 18 },
  tags: { gap: 8, paddingRight: 20 },
  tagChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  tagChipActive: { borderColor: '#e94560', backgroundColor: 'rgba(233,69,96,0.14)' },
  tagText: { color: '#8892a4', fontSize: 13, fontWeight: '700' },
  tagTextActive: { color: 'white' },
  grid: { gap: 14 },
  card: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  gif: { width: '100%', height: 190, backgroundColor: 'rgba(255,255,255,0.08)' },
  cardBody: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  cardTitle: { color: 'white', fontSize: 16, fontWeight: '800' },
  cardMeta: { color: '#8892a4', fontSize: 12, marginTop: 3 },
  savedBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(74,222,128,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  actionButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(233,69,96,0.35)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionButtonSaved: { backgroundColor: 'rgba(233,69,96,0.08)' },
  actionText: { color: '#e94560', fontWeight: '800' },
  shareButton: {
    width: 48,
    minHeight: 44,
    borderRadius: 13,
    backgroundColor: '#e94560',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
