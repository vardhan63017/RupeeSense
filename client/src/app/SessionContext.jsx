import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getToken, setToken } from '../lib/api';

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // 'loading' | 'authenticated' | 'guest'

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!getToken()) {
        setStatus('guest');
        return;
      }
      try {
        const data = await api.get('/auth/me');
        if (!cancelled) {
          setUser(data.user);
          setStatus('authenticated');
        }
      } catch {
        setToken(null);
        if (!cancelled) setStatus('guest');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await api.post('/auth/login', { email, password });
    setUser(data.user);
    setToken(data.token);
    setStatus('authenticated');
    return data.user;
  }, []);

  const register = useCallback(async (name, email, password) => {
    // Registration now requires email verification — do NOT set a session here.
    return api.post('/auth/register', { name, email, password });
  }, []);

  const verifyEmail = useCallback(async (email, code) => {
    const data = await api.post('/auth/verify-email', { email, code });
    setUser(data.user);
    setToken(data.token);
    setStatus('authenticated');
    return data.user;
  }, []);

  const resendCode = useCallback(async (email) => {
    return api.post('/auth/resend-code', { email });
  }, []);

  const forgotPassword = useCallback(async (email) => {
    return api.post('/auth/forgot-password', { email });
  }, []);

  const resetPassword = useCallback(async (email, code, newPassword) => {
    const data = await api.post('/auth/reset-password', { email, code, newPassword });
    setUser(data.user);
    setToken(data.token);
    setStatus('authenticated');
    return data.user;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setStatus('guest');
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      // ignore — caller handles errors where relevant
    }
  }, []);

  return (
    <SessionContext.Provider value={{ user, status, login, register, verifyEmail, resendCode, forgotPassword, resetPassword, logout, setUser, refreshUser }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used within SessionProvider');
  return ctx;
}
