import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../store/auth';
import { createPost, initDb } from '../../store/db';

export default function CreateScreen() {
  const insets = useSafeAreaInsets();
  const { currentUser } = useAuth();
  const [text, setText] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);

  const buttonScale = useSharedValue(1);
  const imageScale = useSharedValue(0);

  const buttonStyle = useAnimatedStyle(() => ({ transform: [{ scale: buttonScale.value }] }));
  const imageStyle = useAnimatedStyle(() => ({ transform: [{ scale: imageScale.value }], opacity: imageScale.value }));

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Нет доступа', 'Разрешите доступ к галерее в настройках телефона');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: true,
      aspect: [4, 3],
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      imageScale.value = withSpring(1, { damping: 14 });
    }
  };

  const removeImage = () => {
    imageScale.value = withTiming(0, { duration: 200 });
    setTimeout(() => setImageUri(null), 200);
  };

  const handlePost = async () => {
    if (!text.trim() && !imageUri) {
      Alert.alert('Пустой пост', 'Добавьте текст или фото');
      return;
    }
    if (!currentUser) {
      Alert.alert('Ошибка', 'Вы не авторизованы');
      return;
    }
    buttonScale.value = withSequence(
      withTiming(0.93, { duration: 80 }),
      withSpring(1, { damping: 12 })
    );
    setPosting(true);
    try {
      await initDb();
      await createPost(currentUser.name, currentUser.email, text.trim(), imageUri);
      setText('');
      setImageUri(null);
      imageScale.value = 0;
      router.replace('/(tabs)/home');
    } catch (e) {
      Alert.alert('Ошибка', 'Не удалось создать пост');
    } finally {
      setPosting(false);
    }
  };

  const canPost = (text.trim().length > 0 || imageUri !== null) && !posting;

  return (
    <LinearGradient colors={['#1a1a2e', '#16213e', '#0f3460']} style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inner}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
            <Text style={styles.title}>Новый пост</Text>
            <Animated.View style={buttonStyle}>
              <TouchableOpacity
                onPress={handlePost}
                activeOpacity={0.85}
                disabled={!canPost}
              >
                <LinearGradient
                  colors={canPost ? ['#e94560', '#c23152'] : ['#444', '#333']}
                  style={styles.postBtn}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                >
                  <Text style={styles.postBtnText}>{posting ? 'Публикую...' : 'Опубликовать'}</Text>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          </View>

          {/* Author */}
          <View style={styles.authorRow}>
            <View style={styles.authorAvatar}>
              <Text style={styles.authorInitials}>
                {(currentUser?.name ?? 'U').split(' ').map((w) => w[0]?.toUpperCase()).slice(0, 2).join('')}
              </Text>
            </View>
            <View>
              <Text style={styles.authorName}>{currentUser?.name ?? 'Пользователь'}</Text>
              <Text style={styles.authorSub}>Публичный пост</Text>
            </View>
          </View>

          {/* Text input */}
          <TextInput
            style={styles.textInput}
            placeholder="Что у вас нового?"
            placeholderTextColor="#8892a4"
            value={text}
            onChangeText={setText}
            multiline
            maxLength={500}
            textAlignVertical="top"
          />

          <Text style={styles.charCount}>{text.length}/500</Text>

          {/* Image preview */}
          {imageUri && (
            <Animated.View style={[styles.imagePreviewWrap, imageStyle]}>
              <Image source={{ uri: imageUri }} style={styles.imagePreview} resizeMode="cover" />
              <TouchableOpacity style={styles.removeImageBtn} onPress={removeImage}>
                <Ionicons name="close-circle" size={26} color="white" />
              </TouchableOpacity>
            </Animated.View>
          )}

          {/* Actions */}
          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.actionChip} onPress={pickImage} activeOpacity={0.75}>
              <LinearGradient
                colors={['rgba(79,172,254,0.15)', 'rgba(79,172,254,0.08)']}
                style={styles.actionChipGradient}
              >
                <Ionicons name="image-outline" size={20} color="#4facfe" />
                <Text style={[styles.actionChipText, { color: '#4facfe' }]}>Фото</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionChip} activeOpacity={0.75}>
              <LinearGradient
                colors={['rgba(240,147,251,0.15)', 'rgba(240,147,251,0.08)']}
                style={styles.actionChipGradient}
              >
                <Ionicons name="happy-outline" size={20} color="#f093fb" />
                <Text style={[styles.actionChipText, { color: '#f093fb' }]}>Настроение</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionChip} activeOpacity={0.75}>
              <LinearGradient
                colors={['rgba(67,233,123,0.15)', 'rgba(67,233,123,0.08)']}
                style={styles.actionChipGradient}
              >
                <Ionicons name="location-outline" size={20} color="#43e97b" />
                <Text style={[styles.actionChipText, { color: '#43e97b' }]}>Место</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Tips */}
          <View style={styles.tipBox}>
            <Ionicons name="bulb-outline" size={16} color="#fbbf24" />
            <Text style={styles.tipText}>Посты видны всем пользователям в ленте</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  title: { fontSize: 26, fontWeight: '800', color: 'white' },
  postBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  postBtnText: { color: 'white', fontWeight: '700', fontSize: 14 },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  authorAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#e94560',
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorInitials: { color: 'white', fontWeight: '800', fontSize: 16 },
  authorName: { fontSize: 15, fontWeight: '700', color: 'white' },
  authorSub: { fontSize: 12, color: '#8892a4', marginTop: 1 },
  textInput: {
    marginHorizontal: 20,
    fontSize: 17,
    color: 'white',
    minHeight: 120,
    lineHeight: 24,
  },
  charCount: {
    textAlign: 'right',
    marginRight: 20,
    marginTop: 6,
    fontSize: 12,
    color: '#8892a4',
  },
  imagePreviewWrap: {
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  imagePreview: { width: '100%', height: 220 },
  removeImageBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    marginTop: 20,
  },
  actionChip: { flex: 1, borderRadius: 12, overflow: 'hidden' },
  actionChipGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
  },
  actionChipText: { fontSize: 13, fontWeight: '600' },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 20,
    marginTop: 24,
    backgroundColor: 'rgba(251,191,36,0.08)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.15)',
  },
  tipText: { fontSize: 13, color: '#fbbf24', flex: 1, lineHeight: 18 },
});
