'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, User, AuthResponse } from './api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (idToken: string) => Promise<void>;
  register: (email: string, username: string, password: string, fullName: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check if user is already logged in on mount
  useEffect(() => {
    const checkAuth = async () => {
      const savedToken = localStorage.getItem('token');
      if (savedToken) {
        try {
          api.setToken(savedToken);
          const userData = await api.verifyToken(savedToken);
          setUser(userData);
          setToken(savedToken);
        } catch (err) {
          // Token is invalid, clear it
          localStorage.removeItem('token');
          api.clearToken();
        }
      }
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      setError(null);
      setIsLoading(true);
      const response: AuthResponse = await api.login(email, password);
      api.setToken(response.access_token);
      setToken(response.access_token);
      setUser(response.user);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async (idToken: string) => {
    try {
      setError(null);
      setIsLoading(true);
      const response: AuthResponse = await api.loginWithGoogle(idToken);
      api.setToken(response.access_token);
      setToken(response.access_token);
      setUser(response.user);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Google login failed';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (
    email: string,
    username: string,
    password: string,
    fullName: string
  ) => {
    try {
      setError(null);
      setIsLoading(true);
      const response: AuthResponse = await api.register(
        email,
        username,
        password,
        fullName
      );
      api.setToken(response.access_token);
      setToken(response.access_token);
      setUser(response.user);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Registration failed';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    api.clearToken();
  };

  return (
    <AuthContext.Provider value={{ user, token, isLoading, error, login, loginWithGoogle, register, logout }}>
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
