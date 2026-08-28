export type LanguageCode = "en" | "ta" | "hi";

export interface Farmer {
  id: string;
  user_id: string;
  farmer_id: string;
  name: string;
  mobile_number: string;
  email: string;
  village: string;
  district: string;
  preferred_language: LanguageCode;
  avatar_url?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ProcurementCentre {
  id: string;
  name: string;
  address: string;
  district: string;
  latitude?: number;
  longitude?: number;
  opening_time?: string;
  closing_time?: string;
  status: "OPEN" | "CLOSED" | "MAINTENANCE";
  code_prefix: string;
}

export interface Commodity {
  id: string;
  name: string;
  status: "ACTIVE" | "INACTIVE";
}

export interface Slot {
  id: string;
  centre_id: string;
  slot_date: string;
  start_time: string;
  end_time: string;
  capacity: number;
  booked_count: number;
  status: "AVAILABLE" | "FULL" | "CLOSED";
}

export interface Token {
  id: string;
  centre_id: string;
  slot_id: string;
  token_number: string;
  token_sequence: number;
  token_date: string;
  status: "AVAILABLE" | "RESERVED" | "SERVED" | "CANCELLED";
  booking_id?: string | null;
}

export type BookingStatus =
  | "BOOKED"
  | "QUEUE_ASSIGNED"
  | "APPROACHING"
  | "ARRIVED"
  | "WAITING"
  | "PROCESSING"
  | "COMPLETED"
  | "CANCELLED"
  | "RESCHEDULED";

export interface Booking {
  id: string;
  booking_reference: string;
  user_id: string;
  farmer_name?: string;
  farmer_id?: string;
  centre_id: string;
  centre_name?: string;
  centre_address?: string;
  slot_id: string;
  token_id?: string;
  token_number: string;
  token_sequence: number;
  commodity_id: string;
  commodity_name: string;
  quantity: number;
  quantity_unit: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  status: BookingStatus;
  queue_status: string;
  estimated_arrival?: string;
  estimated_waiting_minutes: number;
  estimated_processing_minutes: number;
  estimated_departure?: string;
  payment_status?: string;
  created_at: string;
  updated_at?: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  booking_id?: string | null;
  type: string;
  title: string;
  message: string;
  read: boolean;
  created_at: string;
}

export interface QueueStatusResponse {
  success: boolean;
  has_active_booking: boolean;
  booking?: Booking;
  current_token?: string;
  current_token_sequence?: number;
  your_token?: string;
  your_token_sequence?: number;
  queue_position?: number;
  farmers_ahead?: number;
  estimated_waiting_minutes?: number;
  recommended_arrival?: string;
  estimated_departure?: string;
  estimated_processing_minutes?: number;
  approaching?: boolean;
  minutes_until_turn?: number | null;
  recommended_leave?: string | null;
  estimated_turn_time?: string | null;
  centre_name?: string;
  centre_address?: string;
  commodity_name?: string;
  quantity?: number;
  quantity_unit?: string;
  booking_date?: string;
  time_slot?: string;
  status?: string;
  message?: string;
}

export interface AppSettings {
  helpline_number: string;
  sms_enabled: boolean;
  push_notifications_enabled: boolean;
  processing_time_minutes: number;
}