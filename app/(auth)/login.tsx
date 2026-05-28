import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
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
  withRepeat,
  withSequence,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

function FloatingCircle({ size, x, y, delay }: { size: number; x: number; y: number; delay: number }) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(0);

  useEffect(() => {
    opacity.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(0.15, { duration: 2000 }),
          withTiming(0.05, { duration: 2000 })
        ),
        -1,
        true
      )
    );
    translateY.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(-20, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 3000, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: 'white',
          left: x,
          top: y,
        },
        style,
      ]}
    />
  );
}

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login, users } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [error, setError] = useState('');

  const titleOpacity = useSharedValue(0);
  const titleTranslateY = useSharedValue(40);
  const subtitleOpacity = useSharedValue(0);
  const formOpacity = useSharedValue(0);
  const formTranslateY = useSharedValue(60);
  const buttonScale = useSharedValue(1);
  const logoRotate = useSharedValue(0);

  useEffect(() => {
    logoRotate.value = withRepeat(
      withTiming(360, { duration: 8000, easing: Easing.linear }),
      -1
    );
    titleOpacity.value = withDelay(300, withTiming(1, { duration: 700 }));
    titleTranslateY.value = withDelay(300, withSpring(0, { damping: 15 }));
    subtitleOpacity.value = withDelay(600, withTiming(1, { duration: 700 }));
    formOpacity.value = withDelay(900, withTiming(1, { duration: 700 }));
    formTranslateY.value = withDelay(900, withSpring(0, { damping: 15 }));
  }, []);

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleTranslateY.value }],
  }));

  const subtitleStyle = useAnimatedStyle(() => ({
    opacity: subtitleOpacity.value,
  }));

  const formStyle = useAnimatedStyle(() => ({
    opacity: formOpacity.value,
    transform: [{ translateY: formTranslateY.value }],
  }));

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const logoStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${logoRotate.value}deg` }],
  }));

  const handleLogin = async () => {
    setError('');
    buttonScale.value = withSequence(
      withTiming(0.94, { duration: 100 }),
      withSpring(1, { damping: 10 })
    );
    // allow any login if no users registered yet (demo mode)
    if (users.length === 0) {
      setTimeout(() => router.replace('/(tabs)/home'), 200);
      return;
    }
    const ok = await login(email, password);
    if (ok) {
      setTimeout(() => router.replace('/(tabs)/home'), 200);
    } else {
      setError('Неверный email или пароль');
    }
  };

  return (
    <LinearGradient colors={['#1a1a2e', '#16213e', '#0f3460']} style={styles.container}>
      <FloatingCircle size={120} x={-40} y={100} delay={0} />
      <FloatingCircle size={80} x={width - 60} y={200} delay={500} />
      <FloatingCircle size={60} x={width / 2 - 30} y={height - 200} delay={1000} />
      <FloatingCircle size={40} x={20} y={height - 300} delay={1500} />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.inner}>
        <View style={styles.logoContainer}>
          <Animated.View style={[styles.logoRing, logoStyle]}>
            <View style={styles.logoDot} />
          </Animated.View>
          <Ionicons name="pulse" size={42} color="#e94560" style={styles.logoIcon} />
        </View>

        <Animated.Text style={[styles.title, titleStyle]}>Pulse</Animated.Text>
        <Animated.Text style={[styles.subtitle, subtitleStyle]}>
          Делись моментами, которые важны
        </Animated.Text>

        <Animated.View style={[styles.form, formStyle]}>
          <View style={[styles.inputWrapper, emailFocused && styles.inputFocused]}>
            <Ionicons name="mail-outline" size={20} color={emailFocused ? '#e94560' : '#8892a4'} />
            <TextInput
              style={styles.input}
              placeholder="Электронная почта"
              placeholderTextColor="#8892a4"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              onFocus={() => setEmailFocused(true)}
              onBlur={() => setEmailFocused(false)}
            />
          </View>

          <View style={[styles.inputWrapper, passwordFocused && styles.inputFocused]}>
            <Ionicons name="lock-closed-outline" size={20} color={passwordFocused ? '#e94560' : '#8892a4'} />
            <TextInput
              style={styles.input}
              placeholder="Пароль"
              placeholderTextColor="#8892a4"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              onFocus={() => setPasswordFocused(true)}
              onBlur={() => setPasswordFocused(false)}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              <Ionicons
                name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                size={20}
                color="#8892a4"
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.forgotBtn}>
            <Text style={styles.forgotText}>Забыли пароль?</Text>
          </TouchableOpacity>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Animated.View style={buttonStyle}>
            <TouchableOpacity onPress={handleLogin} activeOpacity={0.9}>
              <LinearGradient
                colors={['#e94560', '#c23152']}
                style={styles.loginBtn}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Text style={styles.loginBtnText}>Войти</Text>
                <Ionicons name="arrow-forward" size={20} color="white" />
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>или</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity style={styles.registerBtn} onPress={() => router.push('/(auth)/register')}>
            <Text style={styles.registerText}>
              Нет аккаунта?{' '}
              <Text style={styles.registerLink}>Зарегистрироваться</Text>
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  inner: { flex: 1, justifyContent: 'center', paddingHorizontal: 28 },
  logoContainer: { alignItems: 'center', marginBottom: 16, position: 'relative' },
  logoRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: '#e94560',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
  },
  logoDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#e94560',
    position: 'absolute',
    top: 0,
  },
  logoIcon: { marginTop: 20, zIndex: 1 },
  title: {
    fontSize: 36,
    fontWeight: '800',
    color: 'white',
    textAlign: 'center',
    letterSpacing: 1,
    marginTop: 16,
  },
  subtitle: {
    fontSize: 15,
    color: '#8892a4',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 40,
  },
  form: { width: '100%' },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    gap: 12,
  },
  inputFocused: {
    borderColor: '#e94560',
    backgroundColor: 'rgba(233,69,96,0.08)',
  },
  input: {
    flex: 1,
    color: 'white',
    fontSize: 15,
  },
  forgotBtn: { alignSelf: 'flex-end', marginBottom: 24 },
  forgotText: { color: '#e94560', fontSize: 13 },
  loginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 14,
    gap: 8,
  },
  loginBtnText: { color: 'white', fontSize: 17, fontWeight: '700', letterSpacing: 0.5 },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
    gap: 12,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.12)' },
  dividerText: { color: '#8892a4', fontSize: 13 },
  registerBtn: { alignItems: 'center' },
  registerText: { color: '#8892a4', fontSize: 14 },
  registerLink: { color: '#e94560', fontWeight: '700' },
  errorText: { color: '#e94560', fontSize: 13, textAlign: 'center', marginBottom: 12 },
});
