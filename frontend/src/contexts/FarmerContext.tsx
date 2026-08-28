import React, { createContext, useContext, useState, ReactNode } from "react";
import { FarmerService } from "../services/FarmerService";
import { Farmer, LanguageCode } from "../types";
import { useAuth } from "./AuthContext";
import { useLanguage } from "./LanguageContext";

interface FarmerContextType {
  farmer: Farmer | null;
  loading: boolean;
  preferredLanguage: LanguageCode;
  refreshProfile: () => Promise<Farmer | null>;
  updateProfile: (updates: Partial<Farmer>) => Promise<Farmer>;
}

const FarmerContext = createContext<FarmerContextType>({
  farmer: null,
  loading: false,
  preferredLanguage: "en",
  refreshProfile: async () => null,
  updateProfile: async () => ({} as Farmer),
});

export const FarmerProvider = ({ children }: { children: ReactNode }) => {
  const { user, setUser } = useAuth();
  const { setLanguage } = useLanguage();
  const [loading, setLoading] = useState(false);

  const refreshProfile = async (): Promise<Farmer | null> => {
    if (!user) return null;
    setLoading(true);
    try {
      const profile = await FarmerService.getProfile();
      if (profile) {
        setUser(profile);
        if (profile.preferred_language) {
          setLanguage(profile.preferred_language);
        }
      }
      return profile;
    } catch (e) {
      console.warn("[FarmerContext] refreshProfile error", e);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (updates: Partial<Farmer>): Promise<Farmer> => {
    setLoading(true);
    try {
      const updated = await FarmerService.updateProfile(updates);
      setUser(updated);
      if (updated.preferred_language) {
        await setLanguage(updated.preferred_language);
      }
      return updated;
    } finally {
      setLoading(false);
    }
  };

  const preferredLanguage: LanguageCode = user?.preferred_language || "en";

  return (
    <FarmerContext.Provider
      value={{
        farmer: user,
        loading,
        preferredLanguage,
        refreshProfile,
        updateProfile,
      }}
    >
      {children}
    </FarmerContext.Provider>
  );
};

export const useFarmer = () => useContext(FarmerContext);