import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

interface LocalUser {
  id: string;
  email: string;
  name: string;
  loginAt: string;
}

interface AuthContextType {
  user: LocalUser | null;
  loading: boolean;
  displayName: string;
  signUp: (email: string, password: string, name: string) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const STORAGE_KEY = 'neurostress_user';

function loadUser(): LocalUser | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY) || localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function saveUser(u: LocalUser) {
  const j = JSON.stringify(u);
  localStorage.setItem(STORAGE_KEY, j);
  sessionStorage.setItem(STORAGE_KEY, j);
}

function clearUser() {
  localStorage.removeItem(STORAGE_KEY);
  sessionStorage.removeItem(STORAGE_KEY);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<LocalUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [displayName, setDisplayName] = useState('');

  useEffect(() => {
    const stored = loadUser();
    if (stored) {
      setUser(stored);
      setDisplayName(stored.name || stored.email.split('@')[0]);
    }
    setLoading(false);
  }, []);

  const signUp = async (email: string, password: string, name: string) => {
    if (!email || !password) return { error: 'Email and password required.' };
    if (password.length < 3) return { error: 'Password must be at least 3 characters.' };
    const u: LocalUser = {
      id: 'local_' + Date.now(),
      email: email.trim(),
      name: name || email.split('@')[0],
      loginAt: new Date().toISOString(),
    };
    saveUser(u); setUser(u); setDisplayName(u.name);
    return { error: null };
  };

  const signIn = async (email: string, password: string) => {
    if (!email || !password) return { error: 'Email and password required.' };
    if (password.length < 3) return { error: 'Password too short.' };
    const u: LocalUser = {
      id: 'local_' + Date.now(),
      email: email.trim(),
      name: email.split('@')[0],
      loginAt: new Date().toISOString(),
    };
    saveUser(u); setUser(u); setDisplayName(u.name);
    return { error: null };
  };

  const signOut = async () => {
    clearUser();
    setUser(null);
    setDisplayName('');
  };

  return (
    <AuthContext.Provider value={{ user, loading, displayName, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
