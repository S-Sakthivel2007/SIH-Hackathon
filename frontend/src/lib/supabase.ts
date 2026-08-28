import { createClient } from "@supabase/supabase-js";
import AsyncStorage from "@react-native-async-storage/async-storage";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "";

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.startsWith("http") &&
  !supabaseUrl.includes("your-project")
);

export const getSupabaseConfigError = () => {
  if (!isSupabaseConfigured) {
    return "Supabase configuration is missing.";
  }
  return null;
};

// Custom storage adapter with AsyncStorage for Supabase Auth persistence
const customAsyncStorage = {
  getItem: async (key: string) => {
    try {
      return await AsyncStorage.getItem(key);
    } catch (e) {
      console.warn("[Supabase Storage] getItem error:", e);
      return null;
    }
  },
  setItem: async (key: string, value: string) => {
    try {
      await AsyncStorage.setItem(key, value);
    } catch (e) {
      console.warn("[Supabase Storage] setItem error:", e);
    }
  },
  removeItem: async (key: string) => {
    try {
      await AsyncStorage.removeItem(key);
    } catch (e) {
      console.warn("[Supabase Storage] removeItem error:", e);
    }
  },
};

// Create Supabase client instance if configured or fallback placeholder
export const supabase = createClient(
  isSupabaseConfigured ? supabaseUrl : "https://placeholder-farmer-connect.supabase.co",
  isSupabaseConfigured ? supabaseAnonKey : "placeholder-anon-key-farmer-connect-prod",
  {
    auth: {
      storage: customAsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);