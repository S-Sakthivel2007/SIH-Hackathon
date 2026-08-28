import * as Speech from "expo-speech";
import { Platform } from "react-native";
import { LanguageCode } from "../types";

const getVoiceLocale = (lang: LanguageCode): string => {
  switch (lang) {
    case "ta":
      return "ta-IN";
    case "hi":
      return "hi-IN";
    case "en":
    default:
      return "en-IN";
  }
};

// -------------------------------------------------------------
// Text To Speech (device native, works in Expo Go + web Chrome)
// -------------------------------------------------------------
export const TextToSpeechService = {
  async speak(text: string, language: LanguageCode = "en"): Promise<void> {
    try {
      await Speech.stop();
      const locale = getVoiceLocale(language);
      Speech.speak(text, {
        language: locale,
        rate: 0.92,
        pitch: 1.0,
      });
    } catch (e) {
      console.warn("[TextToSpeechService] speak error:", e);
    }
  },

  async stop(): Promise<void> {
    try {
      await Speech.stop();
    } catch (e) {
      console.warn("[TextToSpeechService] stop error:", e);
    }
  },

  async isSpeaking(): Promise<boolean> {
    try {
      return await Speech.isSpeakingAsync();
    } catch {
      return false;
    }
  },
};

// -------------------------------------------------------------
// Speech To Text (native speech recognition via expo-speech-recognition)
// Lazily loaded so missing native module (Expo Go) never crashes the app.
// -------------------------------------------------------------
let sttModule: any = null;
let sttLoadAttempted = false;

const loadSTT = (): any => {
  if (sttLoadAttempted) return sttModule;
  sttLoadAttempted = true;
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require("expo-speech-recognition");
    sttModule = mod?.ExpoSpeechRecognitionModule || null;
  } catch (e) {
    console.warn("[SpeechToText] native module unavailable:", e);
    sttModule = null;
  }
  return sttModule;
};

export interface SttCallbacks {
  onResult?: (text: string, isFinal: boolean) => void;
  onEnd?: () => void;
  onError?: (code: string) => void;
}

export const SpeechToTextService = {
  /**
   * Whether real microphone speech recognition can run in this environment.
   * - Native dev/production build with the module present -> true
   * - Expo Go (module not built) -> false (module access throws)
   * - Web preview iframe -> false (mic policy is unreliable; use text input)
   */
  isSupported(): boolean {
    if (Platform.OS === "web") return false;
    const m = loadSTT();
    if (!m) return false;
    try {
      if (typeof m.isRecognitionAvailable === "function") {
        return !!m.isRecognitionAvailable();
      }
      return true;
    } catch {
      return false;
    }
  },

  getFallbackMessage(language: LanguageCode = "en"): string {
    if (language === "ta") {
      return "குரல் உள்ளீடு சொந்த Android பயன்பாட்டில் மட்டுமே செயல்படும். இங்கே உங்கள் கேள்வியை தட்டச்சு செய்யலாம்.";
    }
    if (language === "hi") {
      return "वॉइस इनपुट केवल नेटिव Android ऐप में काम करता है। आप यहाँ अपना सवाल टाइप कर सकते हैं।";
    }
    return "Voice input requires the native Android app. You can still type your question here.";
  },

  async requestPermission(): Promise<boolean> {
    const m = loadSTT();
    if (!m) return false;
    try {
      // Prefer the recognizer permission (covers mic + speech on both platforms)
      const res = await m.requestPermissionsAsync();
      return !!res?.granted;
    } catch (e) {
      console.warn("[SpeechToText] permission error:", e);
      return false;
    }
  },

  /**
   * Start listening. Returns a cleanup function that removes listeners and stops.
   */
  start(language: LanguageCode, cb: SttCallbacks): () => void {
    const m = loadSTT();
    if (!m) {
      cb.onError?.("unavailable");
      return () => {};
    }
    const locale = getVoiceLocale(language);
    const subs: any[] = [];
    try {
      subs.push(
        m.addListener("result", (e: any) => {
          const text = e?.results?.[0]?.transcript ?? "";
          cb.onResult?.(text, !!e?.isFinal);
        })
      );
      subs.push(
        m.addListener("error", (e: any) => {
          cb.onError?.(e?.error || "error");
        })
      );
      subs.push(
        m.addListener("end", () => {
          cb.onEnd?.();
        })
      );
      m.start({
        lang: locale,
        interimResults: true,
        continuous: false,
      });
    } catch (e) {
      console.warn("[SpeechToText] start error:", e);
      cb.onError?.("start_failed");
    }
    return () => {
      subs.forEach((s) => {
        try {
          s?.remove?.();
        } catch {
          /* noop */
        }
      });
      try {
        m.stop();
      } catch {
        /* noop */
      }
    };
  },

  stop(): void {
    const m = loadSTT();
    try {
      m?.stop?.();
    } catch {
      /* noop */
    }
  },
};
