import AsyncStorage from "@react-native-async-storage/async-storage";

export interface BookingDraft {
  centre_id?: string;
  centre_name?: string;
  centre_address?: string;
  code_prefix?: string;
  date?: string;
  slot_id?: string;
  start_time?: string;
  end_time?: string;
  commodity_id?: string;
  commodity_name?: string;
  quantity?: number;
  quantity_unit?: string;
  estimated_token?: string;
  token_sequence?: number;
}

const DRAFT_KEY = "@farmer_connect_booking_draft";

export const BookingDraftService = {
  async getDraft(): Promise<BookingDraft> {
    try {
      const raw = await AsyncStorage.getItem(DRAFT_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },

  async updateDraft(updates: Partial<BookingDraft>): Promise<BookingDraft> {
    const current = await this.getDraft();
    const next = { ...current, ...updates };
    await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(next));
    return next;
  },

  async clearDraft(): Promise<void> {
    await AsyncStorage.removeItem(DRAFT_KEY);
  },
};