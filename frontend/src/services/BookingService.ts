import { apiClient } from "./api";
import { Booking, ProcurementCentre, Commodity, Slot } from "../types";

export const BookingService = {
  async getCentres(): Promise<ProcurementCentre[]> {
    const res = await apiClient.get<{ success: boolean; centres: ProcurementCentre[] }>("/centres");
    return res.centres || [];
  },

  async getCommodities(): Promise<Commodity[]> {
    const res = await apiClient.get<{ success: boolean; commodities: Commodity[] }>("/commodities");
    return res.commodities || [];
  },

  async getSlots(centreId: string, date?: string): Promise<Slot[]> {
    const query = date ? `?centre_id=${centreId}&date=${date}` : `?centre_id=${centreId}`;
    const res = await apiClient.get<{ success: boolean; slots: Slot[] }>(`/slots${query}`);
    return res.slots || [];
  },

  async createBooking(bookingData: {
    centre_id: string;
    slot_id: string;
    commodity_id: string;
    commodity_name: string;
    quantity: number;
    quantity_unit?: string;
  }): Promise<{
    success: boolean;
    booking: Booking;
    booking_reference: string;
    token_number: string;
    token_sequence: number;
    estimated_waiting_minutes: number;
    centre_name: string;
    date: string;
    time: string;
  }> {
    return await apiClient.post("/bookings/create-atomic", bookingData);
  },

  async getMyBookings(): Promise<Booking[]> {
    const res = await apiClient.get<{ success: boolean; bookings: Booking[] }>("/bookings/my-bookings");
    return res.bookings || [];
  },

  async getBooking(bookingId: string): Promise<Booking> {
    const res = await apiClient.get<{ success: boolean; booking: Booking }>(`/bookings/${bookingId}`);
    return res.booking;
  },

  async cancelBooking(bookingId: string): Promise<Booking> {
    const res = await apiClient.put<{ success: boolean; booking: Booking }>(`/bookings/${bookingId}/cancel`);
    return res.booking;
  },
};