import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';

const USER_STORAGE_KEY = 'job_targeter_user';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return Boolean(api.getToken() && localStorage.getItem(USER_STORAGE_KEY));
  });

  const [isLoadingSession, setIsLoadingSession] = useState(true);

  // Validate active session token against server on initial mount (including OAuth redirects)
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const urlToken = searchParams.get('token');
    const authError = searchParams.get('error');

    if (urlToken) {
      api.setToken(urlToken);
      // Clean up the URL query params so the token is not visible in address bar
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (authError) {
      console.warn('[Auth] OAuth error received:', authError);
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    const token = api.getToken();
    if (!token) {
      setUser(null);
      setIsAuthenticated(false);
      setIsLoadingSession(false);
      return;
    }

    api.getCurrentUser()
      .then(res => {
        if (res.user) {
          setUser(res.user);
          setIsAuthenticated(true);
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.user));
        } else {
          logout();
        }
      })
      .catch(() => {
        // Token expired or invalid
        logout();
      })
      .finally(() => {
        setIsLoadingSession(false);
      });
  }, []);

  const loginWithPassword = useCallback(async (email, password) => {
    const res = await api.login(email, password);
    if (res.token) {
      api.setToken(res.token);
    }
    const authenticatedUser = res.user || {
      id: 'usr_' + Math.random().toString(36).slice(2, 8),
      email,
      name: email.split('@')[0],
      role: 'Software Engineer'
    };
    setUser(authenticatedUser);
    setIsAuthenticated(true);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(authenticatedUser));
    return authenticatedUser;
  }, []);

  const registerWithPassword = useCallback(async (name, email, password) => {
    const res = await api.register(name, email, password);
    if (res.token) {
      api.setToken(res.token);
    }
    const newUser = res.user || {
      id: 'usr_' + Math.random().toString(36).slice(2, 8),
      name: name || email.split('@')[0],
      email,
      role: 'Software Engineer'
    };
    setUser(newUser);
    setIsAuthenticated(true);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(newUser));
    return newUser;
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setIsAuthenticated(false);
    api.setToken(null);
    localStorage.removeItem(USER_STORAGE_KEY);
  }, []);

  const updateProfile = useCallback((updatedFields) => {
    setUser(prev => {
      const next = { ...prev, ...updatedFields };
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = {
    user,
    isAuthenticated,
    isLoadingSession,
    loginWithPassword,
    registerWithPassword,
    logout,
    updateProfile
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
