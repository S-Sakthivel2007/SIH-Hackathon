import { Linking } from "react-native";
import { apiClient } from "./api";
import { AppSettings, ProcurementCentre, Commodity, Slot } from "../types";

export const HelplineService = {
  async getHelplineNumber(): Promise<string> {
    try {
      const res = await apiClient.get<{ success: boolean; helpline_number: string }>("/helpline");
      return res.helpline_number || "+91 98765 43210";
    } catch (e) {
      return "+91 98765 43210";
    }
  },

  async callHelpline(): Promise<{ success: boolean; message?: string }> {
    const number = await this.getHelplineNumber();
    if (!number || number.trim() === "") {
      return { success: false, message: "Helpline number is not configured yet." };
    }
    const telUrl = `tel:${number.replace(/\s+/g, "")}`;
    const canOpen = await Linking.canOpenURL(telUrl).catch(() => false);
    if (canOpen) {
      await Linking.openURL(telUrl);
      return { success: true };
    } else {
      // Fallback open without canOpen check on web
      await Linking.openURL(telUrl).catch(() => {});
      return { success: true };
    }
  },
};

export const SMSService = {
  async sendSMS(): Promise<{ success: boolean; configured: boolean; message: string }> {
    return await apiClient.post<{ success: boolean; configured: boolean; message: string }>("/sms/send");
  },
};

export const PaymentService = {
  getPaymentStatus(): "NOT_REQUIRED" | "PENDING" | "PAID" | "FAILED" {
    return "NOT_REQUIRED";
  },
};

export const ProcurementCentreService = {
  async getAll(): Promise<ProcurementCentre[]> {
    const res = await apiClient.get<{ success: boolean; centres: ProcurementCentre[] }>("/centres");
    return res.centres || [];
  },
};

export const CommodityService = {
  async getAll(): Promise<Commodity[]> {
    const res = await apiClient.get<{ success: boolean; commodities: Commodity[] }>("/commodities");
    return res.commodities || [];
  },
};

export const SlotService = {
  async getSlotsForCentre(centreId: string, date?: string): Promise<Slot[]> {
    const q = date ? `?centre_id=${centreId}&date=${date}` : `?centre_id=${centreId}`;
    const res = await apiClient.get<{ success: boolean; slots: Slot[] }>(`/slots${q}`);
    return res.slots || [];
  },
};