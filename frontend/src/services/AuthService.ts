import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiClient } from "./api";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { Farmer } from "../types";

export interface AuthResponse {
  success: boolean;
  token?: string;
  user?: Farmer;
  farmer?: Farmer;
  message?: string;
}

export const AuthService = {
  async signup(data: {
    name: string;
    mobile_number: string;
    email: string;
    password: string;
    confirm_password: string;
    village: string;
    district: string;
    preferred_language: string;
  }): Promise<AuthResponse> {
    if (isSupabaseConfigured) {
      try {
        const { data: authData, error: authErr } = await supabase.auth.signUp({
          email: data.email,
          password: data.password,
          options: {
            data: {
              name: data.name,
              mobile_number: data.mobile_number,
              village: data.village,
              district: data.district,
              preferred_language: data.preferred_language,
            },
          },
        });
        if (authErr) throw authErr;
      } catch (err: any) {
        console.warn("[Supabase Auth SignUp Error]", err);
      }
    }

    const res = await apiClient.post<AuthResponse>("/auth/signup", data);
    if (res.token) {
      await AsyncStorage.setItem("@farmer_connect_auth_token", res.token);
      await AsyncStorage.setItem("@farmer_connect_profile", JSON.stringify(res.farmer || res.user));
    }
    return res;
  },

  async login(credentials: { email: string; password: string }): Promise<AuthResponse> {
    if (isSupabaseConfigured) {
      try {
        await supabase.auth.signInWithPassword({
          email: credentials.email,
          password: credentials.password,
        });
      } catch (err) {
        console.warn("[Supabase Auth SignIn Error]", err);
      }
    }

    const res = await apiClient.post<AuthResponse>("/auth/login", credentials);
    if (res.token) {
      await AsyncStorage.setItem("@farmer_connect_auth_token", res.token);
      await AsyncStorage.setItem("@farmer_connect_profile", JSON.stringify(res.farmer || res.user));
    }
    return res;
  },

  async getPersistedSession(): Promise<{ token: string | null; farmer: Farmer | null }> {
    try {
      const token = await AsyncStorage.getItem("@farmer_connect_auth_token");
      const profileStr = await AsyncStorage.getItem("@farmer_connect_profile");
      const farmer = profileStr ? JSON.parse(profileStr) : null;
      return { token, farmer };
    } catch (e) {
      return { token: null, farmer: null };
    }
  },

  async fetchCurrentUser(): Promise<Farmer | null> {
    try {
      const res = await apiClient.get<{ success: boolean; farmer: Farmer }>("/auth/me");
      if (res.farmer) {
        await AsyncStorage.setItem("@farmer_connect_profile", JSON.stringify(res.farmer));
        return res.farmer;
      }
      return null;
    } catch (e) {
      return null;
    }
  },

  async logout(): Promise<void> {
    try {
      if (isSupabaseConfigured) {
        await supabase.auth.signOut();
      }
      await AsyncStorage.removeItem("@farmer_connect_auth_token");
      await AsyncStorage.removeItem("@farmer_connect_profile");
    } catch (e) {
      console.warn("[AuthService logout error]", e);
    }
  },

  async forgotPassword(email: string): Promise<{ success: boolean; message: string }> {
    if (isSupabaseConfigured) {
      try {
        await supabase.auth.resetPasswordForEmail(email);
      } catch (err) {
        console.warn("[Supabase resetPassword error]", err);
      }
    }
    return await apiClient.post<{ success: boolean; message: string }>("/auth/forgot-password", { email });
  },
};