import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { AuthService, AuthResponse } from "../services/AuthService";
import { Farmer } from "../types";

interface AuthContextType {
  user: Farmer | null;
  session: string | null;
  loading: boolean;
  login: (credentials: { email: string; password: string }) => Promise<AuthResponse>;
  signup: (data: {
    name: string;
    mobile_number: string;
    email: string;
    password: string;
    confirm_password: string;
    village: string;
    district: string;
    preferred_language: string;
  }) => Promise<AuthResponse>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ success: boolean; message: string }>;
  setUser: (user: Farmer | null) => void;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  login: async () => ({ success: false }),
  signup: async () => ({ success: false }),
  logout: async () => {},
  resetPassword: async () => ({ success: false, message: "" }),
  setUser: () => {},
  refreshSession: async () => {},
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<Farmer | null>(null);
  const [session, setSession] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshSession = async () => {
    try {
      const { token, farmer } = await AuthService.getPersistedSession();
      if (token) {
        setSession(token);
        if (farmer) {
          setUser(farmer);
        }
        // Fetch fresh profile from backend to ensure data consistency
        const fresh = await AuthService.fetchCurrentUser();
        if (fresh) {
          setUser(fresh);
        }
      } else {
        setSession(null);
        setUser(null);
      }
    } catch (e) {
      console.warn("[AuthContext refreshSession error]", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshSession();
  }, []);

  const login = async (credentials: { email: string; password: string }) => {
    const res = await AuthService.login(credentials);
    if (res.success && res.token) {
      setSession(res.token);
      setUser(res.farmer || res.user || null);
    }
    return res;
  };

  const signup = async (data: any) => {
    const res = await AuthService.signup(data);
    if (res.success && res.token) {
      setSession(res.token);
      setUser(res.farmer || res.user || null);
    }
    return res;
  };

  const logout = async () => {
    await AuthService.logout();
    setSession(null);
    setUser(null);
  };

  const resetPassword = async (email: string) => {
    return await AuthService.forgotPassword(email);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        login,
        signup,
        logout,
        resetPassword,
        setUser,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);