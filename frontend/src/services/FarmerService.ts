import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiClient } from "./api";
import { Farmer } from "../types";

export const FarmerService = {
  async getProfile(): Promise<Farmer> {
    const res = await apiClient.get<{ success: boolean; farmer: Farmer }>("/farmer/profile");
    if (res.farmer) {
      await AsyncStorage.setItem("@farmer_connect_profile", JSON.stringify(res.farmer));
    }
    return res.farmer;
  },

  async updateProfile(updates: Partial<Farmer>): Promise<Farmer> {
    const res = await apiClient.put<{ success: boolean; farmer: Farmer }>("/farmer/profile", updates);
    if (res.farmer) {
      await AsyncStorage.setItem("@farmer_connect_profile", JSON.stringify(res.farmer));
    }
    return res.farmer;
  },
};