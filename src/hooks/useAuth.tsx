/**
 * Authentication Context and Hooks
 * Manages user authentication state and provides auth utilities
 */

import { createContext, useContext, useState, type ReactNode } from 'react';
import { authService, type User, type Settings } from '../services/authService';

interface AuthContextType {
  user: User | null;
  settings: Settings | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  logout: () => void;
  signup: (email: string, password: string, institution: string, role: 'teacher' | 'admin' | 'principal') => Promise<void>;
  fetchProfile: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<void>;
  changePassword: (oldPassword: string, newPassword: string) => Promise<void>;
  fetchSettings: () => Promise<void>;
  updateSettings: (settings: Partial<Settings>) => Promise<void>;
  uploadAvatar: (file: File) => Promise<string>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('authToken'));
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = () => setError(null);

  const login = async (email: string, password: string, rememberMe: boolean) => {
    clearError();
    setIsLoading(true);
    try {
      const { token: newToken, user: newUser } = await authService.loginUser(email, password, rememberMe);
      setToken(newToken);
      setUser(newUser);
      localStorage.setItem('authToken', newToken);
      if (rememberMe) {
        localStorage.setItem('rememberMe', 'true');
      }
    } catch (err: any) {
      const errorMsg = err.message || 'Login failed';
      setError(errorMsg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setSettings(null);
    setToken(null);
    localStorage.removeItem('authToken');
    localStorage.removeItem('rememberMe');
    clearError();
  };

  const signup = async (email: string, password: string, institution: string, role: 'teacher' | 'admin' | 'principal') => {
    clearError();
    setIsLoading(true);
    try {
      const { token: newToken } = await authService.signupUser(email, password, institution, role);
      setToken(newToken);
      localStorage.setItem('authToken', newToken);
    } catch (err: any) {
      const errorMsg = err.message || 'Signup failed';
      setError(errorMsg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const fetchProfile = async () => {
    clearError();
    setIsLoading(true);
    try {
      const profile = await authService.fetchUserProfile();
      setUser(profile);
    } catch (err: any) {
      const errorMsg = err.message || 'Failed to fetch profile';
      setError(errorMsg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const updateProfile = async (updates: Partial<User>) => {
    clearError();
    setIsLoading(true);
    try {
      const updatedUser = await authService.updateUserProfile(updates);
      setUser(updatedUser);
    } catch (err: any) {
      const errorMsg = err.message || 'Failed to update profile';
      setError(errorMsg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const changePassword = async (oldPassword: string, newPassword: string) => {
    clearError();
    setIsLoading(true);
    try {
      await authService.changePassword(oldPassword, newPassword);
    } catch (err: any) {
      const errorMsg = err.message || 'Failed to change password';
      setError(errorMsg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSettings = async () => {
    clearError();
    setIsLoading(true);
    try {
      const userSettings = await authService.fetchSettings();
      setSettings(userSettings);
    } catch (err: any) {
      const errorMsg = err.message || 'Failed to fetch settings';
      setError(errorMsg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const updateSettings = async (updates: Partial<Settings>) => {
    clearError();
    setIsLoading(true);
    try {
      const updatedSettings = await authService.updateSettings(updates);
      setSettings(updatedSettings);
    } catch (err: any) {
      const errorMsg = err.message || 'Failed to update settings';
      setError(errorMsg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const uploadAvatar = async (file: File): Promise<string> => {
    clearError();
    setIsLoading(true);
    try {
      const { url } = await authService.uploadAvatar(file);
      return url;
    } catch (err: any) {
      const errorMsg = err.message || 'Failed to upload avatar';
      setError(errorMsg);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const value: AuthContextType = {
    user,
    settings,
    token,
    isLoading,
    error,
    login,
    logout,
    signup,
    fetchProfile,
    updateProfile,
    changePassword,
    fetchSettings,
    updateSettings,
    uploadAvatar,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}
