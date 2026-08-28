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

// ISO code variants a device might report for each app language.
const LANG_CODE_MAP: Record<LanguageCode, string[]> = {
  en: ["en"],
  ta: ["ta", "tam"],
  hi: ["hi", "hin"],
};

const langMatches = (voiceLang: string | undefined, want: LanguageCode): boolean => {
  const l = (voiceLang || "").toLowerCase().replace("_", "-");
  return LANG_CODE_MAP[want].some((c) => l.startsWith(c));
};

export interface SpeakResult {
  spoken: boolean;
  reason?: "no-voice" | "error";
  voiceName?: string;
}

// ---- Web voice loading (voices load asynchronously in browsers) ----
const getWebVoices = (): Promise<any[]> =>
  new Promise((resolve) => {
    try {
      const synth = (globalThis as any)?.window?.speechSynthesis;
      if (!synth) return resolve([]);
      const existing = synth.getVoices();
      if (existing && existing.length) return resolve(existing);
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve(synth.getVoices() || []);
      };
      synth.onvoiceschanged = done;
      setTimeout(done, 1200);
    } catch {
      resolve([]);
    }
  });

const pickVoice = (voices: any[], want: LanguageCode): any | null => {
  if (!voices || !voices.length) return null;
  if (want === "en") {
    return (
      voices.find((v) => langMatches(v.lang, "en") && /in/i.test(v.lang || "")) ||
      voices.find((v) => (v.lang || "").toLowerCase().startsWith("en-us")) ||
      voices.find((v) => langMatches(v.lang, "en")) ||
      null
    );
  }
  // Tamil / Hindi: exact locale first, then any matching-language voice.
  const exact = getVoiceLocale(want).toLowerCase();
  return (
    voices.find((v) => (v.lang || "").toLowerCase().replace("_", "-") === exact) ||
    voices.find((v) => langMatches(v.lang, want)) ||
    null
  );
};

// -------------------------------------------------------------
// Text To Speech — locale + voice follow the requested language.
// Returns a result so the UI can show a proper fallback instead of
// silently speaking English when a Tamil/Hindi voice is unavailable.
// -------------------------------------------------------------
export const TextToSpeechService = {
  async speak(text: string, language: LanguageCode = "en"): Promise<SpeakResult> {
    const locale = getVoiceLocale(language);

    // ---------- WEB (browser Web Speech API) ----------
    if (Platform.OS === "web") {
      try {
        const synth = (globalThis as any)?.window?.speechSynthesis;
        if (!synth || typeof (globalThis as any).SpeechSynthesisUtterance === "undefined") {
          return { spoken: false, reason: "error" };
        }
        synth.cancel();
        const voices = await getWebVoices();
        const voice = pickVoice(voices, language);
        console.log(
          `[TTS][web] language: ${language} | locale: ${locale} | voice: ${voice?.name || "none"} (${voice?.lang || "-"})`
        );
        if (!voice && language !== "en") {
          return { spoken: false, reason: "no-voice" };
        }
        const utt = new (globalThis as any).SpeechSynthesisUtterance(text);
        utt.lang = voice?.lang || locale;
        if (voice) utt.voice = voice;
        utt.rate = 0.95;
        utt.pitch = 1.0;
        synth.speak(utt);
        return { spoken: true, voiceName: voice?.name };
      } catch (e) {
        console.warn("[TTS][web] error:", e);
        return { spoken: false, reason: "error" };
      }
    }

    // ---------- NATIVE (expo-speech / OS TTS engine) ----------
    try {
      await Speech.stop();
      let voices: any[] = [];
      try {
        voices = await Speech.getAvailableVoicesAsync();
      } catch {
        voices = [];
      }
      // expo-speech Voice uses `.language` (e.g. "ta-IN") and `.identifier`.
      const match =
        voices.find((v: any) => {
          const exact = getVoiceLocale(language).toLowerCase();
          return (v.language || "").toLowerCase().replace("_", "-") === exact;
        }) || voices.find((v: any) => langMatches(v.language, language));

      console.log(
        `[TTS][native] language: ${language} | locale: ${locale} | voice: ${match?.identifier || "none"} (${match?.language || "-"})`
      );

      // For Tamil/Hindi, require a real matching voice/language pack; otherwise
      // the engine would silently fall back to English.
      if (!match && language !== "en") {
        return { spoken: false, reason: "no-voice" };
      }

      Speech.speak(text, {
        language: locale,
        voice: match?.identifier,
        rate: 0.92,
        pitch: 1.0,
      });
      return { spoken: true, voiceName: match?.identifier };
    } catch (e) {
      console.warn("[TTS][native] speak error:", e);
      return { spoken: false, reason: "error" };
    }
  },

  async stop(): Promise<void> {
    try {
      if (Platform.OS === "web") {
        const synth = (globalThis as any)?.window?.speechSynthesis;
        synth?.cancel?.();
        return;
      }
      await Speech.stop();
    } catch (e) {
      console.warn("[TextToSpeechService] stop error:", e);
    }
  },

  async isSpeaking(): Promise<boolean> {
    try {
      if (Platform.OS === "web") {
        return !!(globalThis as any)?.window?.speechSynthesis?.speaking;
      }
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
