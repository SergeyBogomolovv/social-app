import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Dimensions,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useAuth } from '../../store/auth';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withSequence,
  interpolateColor,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const STEPS = ['Личное', 'Аккаунт', 'Готово'];

function StepIndicator({ currentStep }: { currentStep: number }) {
  return (
    <View style={styles.stepRow}>
      {STEPS.map((label, i) => {
        const isActive = i === currentStep;
        const isDone = i < currentStep;
        return (
          <View key={i} style={styles.stepItem}>
            <View style={[styles.stepCircle, (isActive || isDone) && styles.stepCircleActive]}>
              {isDone ? (
                <Ionicons name="checkmark" size={14} color="white" />
              ) : (
                <Text style={[styles.stepNum, isActive && { color: 'white' }]}>{i + 1}</Text>
              )}
            </View>
            <Text style={[styles.stepLabel, isActive && styles.stepLabelActive]}>{label}</Text>
            {i < STEPS.length - 1 && (
              <View style={[styles.stepLine, isDone && styles.stepLineDone]} />
            )}
          </View>
        );
      })}
    </View>
  );
}

export default function RegisterScreen() {
  const { register } = useAuth();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const slideX = useSharedValue(0);
  const containerOpacity = useSharedValue(0);
  const buttonScale = useSharedValue(1);
  const headerOpacity = useSharedValue(0);
  const headerTranslateY = useSharedValue(30);

  useEffect(() => {
    containerOpacity.value = withTiming(1, { duration: 600 });
    headerOpacity.value = withDelay(200, withTiming(1, { duration: 600 }));
    headerTranslateY.value = withDelay(200, withSpring(0, { damping: 15 }));
  }, []);

  const containerStyle = useAnimatedStyle(() => ({ opacity: containerOpacity.value }));
  const headerStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
    transform: [{ translateY: headerTranslateY.value }],
  }));
  const buttonAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const goNext = async () => {
    setError('');
    if (step < 2) {
      buttonScale.value = withSequence(
        withTiming(0.94, { duration: 80 }),
        withSpring(1, { damping: 10 })
      );
      if (step === 0 && !name.trim()) {
        setError('Введите имя');
        return;
      }
      if (step === 1) {
        const result = await register(name, email, password, confirmPassword);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        Alert.alert('Успешно', 'Регистрация прошла успешно');
      }
      setStep(step + 1);
    } else {
      router.replace('/(tabs)/home');
    }
  };

  const renderStep = () => {
    if (step === 0) {
      return (
        <View style={styles.stepContent}>
          <Text style={styles.stepTitle}>Как вас зовут?</Text>
          <Text style={styles.stepHint}>Расскажите, как к вам обращаться</Text>
          <Field icon="person-outline" placeholder="Полное имя" value={name} onChangeText={setName} />
        </View>
      );
    }
    if (step === 1) {
      return (
        <View style={styles.stepContent}>
          <Text style={styles.stepTitle}>Создать аккаунт</Text>
          <Text style={styles.stepHint}>Данные для входа в систему</Text>
          <Field icon="mail-outline" placeholder="Электронная почта" value={email} onChangeText={setEmail} keyboardType="email-address" />
          <Field icon="lock-closed-outline" placeholder="Пароль" value={password} onChangeText={setPassword} secure />
          <Field icon="lock-closed-outline" placeholder="Подтвердите пароль" value={confirmPassword} onChangeText={setConfirmPassword} secure />
        </View>
      );
    }
    return (
      <View style={[styles.stepContent, styles.successContent]}>
        <View style={styles.successCircle}>
          <Ionicons name="checkmark-circle" size={80} color="#4ade80" />
        </View>
        <Text style={styles.successTitle}>Всё готово!</Text>
        <Text style={styles.successSubtitle}>
          Добро пожаловать в Pulse, {name || 'Пользователь'}!{'\n'}Начинайте делиться своими моментами.
        </Text>
      </View>
    );
  };

  return (
    <LinearGradient colors={['#1a1a2e', '#16213e', '#0f3460']} style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.inner}>
        <Animated.View style={headerStyle}>
          <TouchableOpacity style={styles.backBtn} onPress={() => step === 0 ? router.back() : setStep(step - 1)}>
            <Ionicons name="chevron-back" size={22} color="white" />
            <Text style={styles.backText}>{step === 0 ? 'Войти' : 'Назад'}</Text>
          </TouchableOpacity>
          <Text style={styles.screenTitle}>Регистрация</Text>
          <StepIndicator currentStep={step} />
        </Animated.View>

        <Animated.View style={[styles.card, containerStyle]}>
          {renderStep()}
          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Animated.View style={buttonAnimStyle}>
            <TouchableOpacity onPress={goNext} activeOpacity={0.9}>
              <LinearGradient
                colors={step === 2 ? ['#4ade80', '#22c55e'] : ['#e94560', '#c23152']}
                style={styles.nextBtn}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Text style={styles.nextBtnText}>{step === 2 ? 'Начать путешествие' : 'Продолжить'}</Text>
                <Ionicons name={step === 2 ? 'rocket-outline' : 'arrow-forward'} size={20} color="white" />
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

function Field({ icon, placeholder, value, onChangeText, keyboardType, secure }: any) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.inputWrapper, focused && styles.inputFocused]}>
      <Ionicons name={icon} size={20} color={focused ? '#e94560' : '#8892a4'} />
      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor="#8892a4"
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        secureTextEntry={secure}
        autoCapitalize="none"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1, paddingHorizontal: 24, paddingTop: 60 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 20 },
  backText: { color: 'white', fontSize: 15 },
  screenTitle: { fontSize: 32, fontWeight: '800', color: 'white', marginBottom: 24 },
  stepRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 32 },
  stepItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  stepCircleActive: { backgroundColor: '#e94560', borderColor: '#e94560' },
  stepNum: { color: '#8892a4', fontSize: 12, fontWeight: '600' },
  stepLabel: { color: '#8892a4', fontSize: 12, marginRight: 6 },
  stepLabelActive: { color: 'white' },
  stepLine: { width: 24, height: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginHorizontal: 2 },
  stepLineDone: { backgroundColor: '#e94560' },
  card: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  stepContent: { marginBottom: 24 },
  stepTitle: { fontSize: 22, fontWeight: '700', color: 'white', marginBottom: 6 },
  stepHint: { fontSize: 14, color: '#8892a4', marginBottom: 20 },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    gap: 12,
  },
  inputFocused: { borderColor: '#e94560', backgroundColor: 'rgba(233,69,96,0.08)' },
  input: { flex: 1, color: 'white', fontSize: 15 },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 14,
    gap: 8,
  },
  nextBtnText: { color: 'white', fontSize: 17, fontWeight: '700' },
  errorText: { color: '#fca5a5', fontSize: 13, marginBottom: 14, lineHeight: 18 },
  successContent: { alignItems: 'center', paddingVertical: 20 },
  successCircle: { marginBottom: 20 },
  successTitle: { fontSize: 26, fontWeight: '800', color: 'white', marginBottom: 10 },
  successSubtitle: { fontSize: 15, color: '#8892a4', textAlign: 'center', lineHeight: 22 },
});
