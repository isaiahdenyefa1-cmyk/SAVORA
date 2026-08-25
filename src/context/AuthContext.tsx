import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { DeliveryAddress, UserProfile, UserRole } from '../types';

interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isAuthLoading: boolean;
  sendOtp: (email: string, fullName?: string) => Promise<{ success: boolean; message: string }>;
  verifyOtp: (email: string, otp: string, fullName?: string) => Promise<UserProfile>;
  resendOtp: (email: string) => Promise<{ success: boolean; message: string }>;
  login: (email: string, role?: UserRole, name?: string, id?: string) => Promise<UserProfile>;
  logout: () => Promise<void>;
  saveAddress: (address: DeliveryAddress) => void;
  removeAddress?: (address: string) => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const token = localStorage.getItem('savora_session_token');
      const saved = localStorage.getItem('savora_user');
      if (token && saved) return JSON.parse(saved);
    } catch {}
    return null;
  });

  // Verify and fetch active server-side session on app boot
  useEffect(() => {
    let isMounted = true;

    async function loadSession() {
      try {
        const { user: sessionUser } = await api.getSession();
        if (isMounted) {
          if (sessionUser) {
            setUser(sessionUser);
            localStorage.setItem('savora_user', JSON.stringify(sessionUser));
          } else {
            setUser(null);
            localStorage.removeItem('savora_user');
            localStorage.removeItem('savora_session_token');
          }
        }
      } catch (err) {
        console.warn('[Auth] Session check notice:', err);
        if (isMounted) {
          setUser(null);
          localStorage.removeItem('savora_user');
          localStorage.removeItem('savora_session_token');
        }
      } finally {
        if (isMounted) {
          setIsAuthLoading(false);
        }
      }
    }

    loadSession();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (user) {
      localStorage.setItem('savora_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('savora_user');
    }
  }, [user]);

  /**
   * Dispatches server-side Email OTP
   */
  const sendOtp = async (email: string, fullName?: string) => {
    return await api.sendOtp(email, fullName);
  };

  /**
   * Resends server-side Email OTP with cooldown enforcement
   */
  const resendOtp = async (email: string) => {
    return await api.resendOtp(email);
  };

  /**
   * Verifies OTP code, establishes HTTP-only cookie + session token, and sets user state
   */
  const verifyOtp = async (email: string, otp: string, fullName?: string): Promise<UserProfile> => {
    const result = await api.verifyOtp(email, otp, fullName);
    if (result.user) {
      setUser(result.user);
      localStorage.setItem('savora_user', JSON.stringify(result.user));
      if (result.token) {
        localStorage.setItem('savora_session_token', result.token);
      }
      return result.user;
    }
    throw new Error('Verification completed but profile could not be loaded.');
  };

  /**
   * Legacy login fallback
   */
  const login = async (email: string, _role?: UserRole, name?: string, id?: string): Promise<UserProfile> => {
    const normalizedEmail = email.toLowerCase().trim();
    const profile = await api.syncProfile({
      id,
      email: normalizedEmail,
      full_name: name || (normalizedEmail === 'isaiahdenyefa1@gmail.com' ? 'Isaiah Denyefa' : undefined),
    });

    if (profile) {
      setUser(profile);
      return profile;
    }
    throw new Error('Failed to retrieve user profile.');
  };

  /**
   * Log out from server and clear all local state
   */
  const logout = async () => {
    await api.logout();
    setUser(null);
    localStorage.removeItem('savora_user');
    localStorage.removeItem('savora_session_token');
  };

  const saveAddress = (address: DeliveryAddress) => {
    if (!user) return;
    const current = user.saved_addresses || [];
    const updated = [address, ...current.filter((a) => a.address !== address.address)];
    setUser({ ...user, saved_addresses: updated });
  };

  const removeAddress = (addrText: string) => {
    if (!user) return;
    const current = user.saved_addresses || [];
    const updated = current.filter((a) => a.address !== addrText);
    setUser({ ...user, saved_addresses: updated });
  };

  const updateProfile = (updates: Partial<UserProfile>) => {
    if (!user) return;
    const { role: _ignoredRole, ...safeUpdates } = updates;
    setUser({ ...user, ...safeUpdates });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin' || user?.email?.toLowerCase().trim() === 'isaiahdenyefa1@gmail.com',
        isAuthLoading,
        sendOtp,
        verifyOtp,
        resendOtp,
        login,
        logout,
        saveAddress,
        removeAddress,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
