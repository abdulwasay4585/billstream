import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../api/client';

export interface User {
  id: string;
  email: string;
  full_name: string;
  tenant_name?: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const handleUnauthorized = () => {
      localStorage.removeItem('bs_token');
      setUser(null);
    };

    window.addEventListener('bs-unauthorized', handleUnauthorized);

    const token = localStorage.getItem('bs_token');
    if (token) {
      authAPI.me()
        .then((data) => setUser(data))
        .catch(() => {
          localStorage.removeItem('bs_token');
          setUser(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }

    return () => {
      window.removeEventListener('bs-unauthorized', handleUnauthorized);
    };
  }, []);

  const login = async (email: string, password: string) => {
    const data = await authAPI.login(email, password);
    localStorage.setItem('bs_token', data.token);
    setUser(data.user);
  };

  const register = async (body: any) => {
    const data = await authAPI.register(body);
    localStorage.setItem('bs_token', data.token);
    setUser(data.user);
  };

  const logout = () => {
    localStorage.removeItem('bs_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
