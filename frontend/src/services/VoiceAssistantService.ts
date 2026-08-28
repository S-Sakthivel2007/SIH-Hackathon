import { apiClient } from "./api";
import { LanguageCode } from "../types";

export interface VoiceAssistantResponse {
  success: boolean;
  response: string;
  action?: "start_booking" | "show_queue" | "show_bookings";
  data?: any;
}

export const VoiceAssistantService = {
  async queryAssistant(query: string, language: LanguageCode = "en"): Promise<VoiceAssistantResponse> {
    return await apiClient.post<VoiceAssistantResponse>("/voice/assistant", {
      query,
      language,
    });
  },
};