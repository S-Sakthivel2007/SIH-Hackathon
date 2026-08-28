import { apiClient } from "./api";
import { QueueStatusResponse } from "../types";

export const QueueService = {
  async getQueueStatus(bookingId?: string): Promise<QueueStatusResponse> {
    const query = bookingId ? `?booking_id=${bookingId}` : "";
    return await apiClient.get<QueueStatusResponse>(`/queue/status${query}`);
  },
};

export const TokenService = {
  async getAvailableTokenPreview(centreId: string, slotId: string) {
    // Derive next estimated token from slot
    const slots = await apiClient.get<{ success: boolean; slots: any[] }>(`/slots?centre_id=${centreId}`);
    const currentSlot = slots.slots?.find((s) => s.id === slotId);
    const seq = (currentSlot?.booked_count || 0) + 1;
    return { sequence: seq };
  },
};