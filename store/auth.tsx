import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface User {
  name: string;
  email: string;
  password: string;
}

type AuthResult = { ok: true } | { ok: false; error: string };

interface AuthContextType {
  currentUser: User | null;
  users: User[];
  isReady: boolean;
  register: (name: string, email: string, password: string, confirmPassword: string) => Promise<AuthResult>;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const USERS_KEY = 'wanderlust_users';
const CURRENT_USER_KEY = 'wanderlust_current_user';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [storedUsers, storedUser] = await Promise.all([
          AsyncStorage.getItem(USERS_KEY),
          AsyncStorage.getItem(CURRENT_USER_KEY),
        ]);
        if (storedUsers) setUsers(JSON.parse(storedUsers));
        if (storedUser) setCurrentUser(JSON.parse(storedUser));
      } finally {
        setIsReady(true);
      }
    })();
  }, []);

  const register = async (
    name: string,
    email: string,
    password: string,
    confirmPassword: string
  ): Promise<AuthResult> => {
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedName = name.trim();

    if (!normalizedName) return { ok: false, error: 'Введите имя' };
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      return { ok: false, error: 'Введите корректный email' };
    }
    if (password.length < 6) {
      return { ok: false, error: 'Пароль должен быть не короче 6 символов' };
    }
    if (password !== confirmPassword) {
      return { ok: false, error: 'Пароли не совпадают' };
    }
    if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return { ok: false, error: 'Пользователь с таким email уже зарегистрирован' };
    }

    const newUser: User = { name: normalizedName, email: normalizedEmail, password };
    const updated = [...users, newUser];
    setUsers(updated);
    setCurrentUser(newUser);
    await Promise.all([
      AsyncStorage.setItem(USERS_KEY, JSON.stringify(updated)),
      AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(newUser)),
    ]);
    return { ok: true };
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    const found = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password);
    if (!found) return false;
    setCurrentUser(found);
    await AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(found));
    return true;
  };

  const logout = async () => {
    setCurrentUser(null);
    await AsyncStorage.removeItem(CURRENT_USER_KEY);
  };

  return (
    <AuthContext.Provider value={{ currentUser, users, isReady, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
