import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface User {
  name: string;
  email: string;
  password: string;
}

interface AuthContextType {
  currentUser: User | null;
  users: User[];
  register: (name: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const USERS_KEY = 'wanderlust_users';
const CURRENT_USER_KEY = 'wanderlust_current_user';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    (async () => {
      const [storedUsers, storedUser] = await Promise.all([
        AsyncStorage.getItem(USERS_KEY),
        AsyncStorage.getItem(CURRENT_USER_KEY),
      ]);
      if (storedUsers) setUsers(JSON.parse(storedUsers));
      if (storedUser) setCurrentUser(JSON.parse(storedUser));
    })();
  }, []);

  const register = async (name: string, email: string, password: string) => {
    const newUser: User = { name, email, password };
    const updated = [...users, newUser];
    setUsers(updated);
    setCurrentUser(newUser);
    await Promise.all([
      AsyncStorage.setItem(USERS_KEY, JSON.stringify(updated)),
      AsyncStorage.setItem(CURRENT_USER_KEY, JSON.stringify(newUser)),
    ]);
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    const found = users.find((u) => u.email === email && u.password === password);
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
    <AuthContext.Provider value={{ currentUser, users, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
