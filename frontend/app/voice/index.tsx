import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/src/components/ScreenContainer";
import { Header } from "@/src/components/Header";
import { BottomTabBar } from "@/src/components/BottomTabBar";
import { LanguageModal } from "@/src/components/LanguageModal";
import { VoiceAssistantService } from "@/src/services/VoiceAssistantService";
import { TextToSpeechService, SpeechToTextService } from "@/src/services/SpeechServices";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { colors, spacing, borderRadius } from "@/src/constants/theme";
import { LanguageCode } from "@/src/types";

interface Message {
  id: string;
  text: string;
  sender: "user" | "assistant";
  action?: string;
  data?: any;
  lang?: LanguageCode;
}

type VoiceState = "IDLE" | "LISTENING" | "PROCESSING" | "RESPONDING" | "ERROR";

export default function VoiceScreen() {
  const router = useRouter();
  const { t, language } = useLanguage();

  const welcomeText =
    language === "ta"
      ? "வணக்கம்! உங்கள் டோக்கன், வரிசை நிலை, வருகை நேரம் அல்லது பயிர் முன்பதிவு பற்றி என்னிடம் கேட்கலாம்."
      : language === "hi"
      ? "नमस्ते! आप अपने टोकन, कतार स्थिति, आगमन समय या फसल बुकिंग के बारे में पूछ सकते हैं।"
      : "Hello! You can ask me about your active token, queue status, arrival time, or book crop procurement.";

  const [messages, setMessages] = useState<Message[]>([
    { id: "welcome", text: welcomeText, sender: "assistant", lang: language },
  ]);

  const [queryInput, setQueryInput] = useState("");
  const [voiceState, setVoiceState] = useState<VoiceState>("IDLE");
  const [showLangModal, setShowLangModal] = useState(false);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [showSettingsLink, setShowSettingsLink] = useState(false);
  const [partialText, setPartialText] = useState("");

  const scrollRef = useRef<ScrollView>(null);
  const stopFnRef = useRef<(() => void) | null>(null);
  const permissionDeniedRef = useRef(false);

  useEffect(() => {
    return () => {
      // cleanup any active recognition when leaving the screen
      if (stopFnRef.current) stopFnRef.current();
      TextToSpeechService.stop();
    };
  }, []);

  const scrollToEnd = () => {
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  };

  const localizedError = (): string => {
    if (language === "ta") return "இப்போது உங்கள் கோரிக்கையை செயல்படுத்த முடியவில்லை. மீண்டும் முயற்சிக்கவும்.";
    if (language === "hi") return "अभी आपका अनुरोध संसाधित नहीं हो सका। कृपया पुनः प्रयास करें।";
    return "Could not process your request right now. Please try again.";
  };

  const noVoiceMessage = (lang: LanguageCode): string => {
    if (lang === "ta") return "தமிழ் குரல் இந்த சாதனத்தில் கிடைக்கவில்லை. உரையாக படிக்கவும்.";
    if (lang === "hi") return "इस डिवाइस पर हिंदी आवाज़ उपलब्ध नहीं है। कृपया टेक्स्ट पढ़ें।";
    return "Audio voice is not available on this device.";
  };

  const quickPrompts = [
    t.voice.promptToken,
    t.voice.promptArrival,
    t.voice.promptQueue,
    t.voice.promptBookings,
    t.voice.promptBookPaddy,
  ];

  const handleSendQuery = async (queryText: string) => {
    const cleanText = queryText.trim();
    if (!cleanText) return;

    const userMsg: Message = { id: Date.now().toString(), text: cleanText, sender: "user" };
    setMessages((prev) => [...prev, userMsg]);
    setQueryInput("");
    setNoticeMessage(null);
    setVoiceState("PROCESSING");
    scrollToEnd();

    try {
      const res = await VoiceAssistantService.queryAssistant(cleanText, language);
      const responseLang = language;
      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        text: res.response,
        sender: "assistant",
        action: res.action,
        data: res.data,
        lang: responseLang,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      scrollToEnd();
      setVoiceState("RESPONDING");
      const spoken = await TextToSpeechService.speak(res.response, responseLang);
      if (!spoken.spoken && spoken.reason === "no-voice") {
        setNoticeMessage(noVoiceMessage(responseLang));
      }
      setVoiceState("IDLE");
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        { id: (Date.now() + 1).toString(), text: localizedError(), sender: "assistant" },
      ]);
      setVoiceState("ERROR");
      scrollToEnd();
    }
  };

  const stopListening = () => {
    if (stopFnRef.current) {
      stopFnRef.current();
      stopFnRef.current = null;
    }
    setPartialText("");
    if (voiceState === "LISTENING") setVoiceState("IDLE");
  };

  const beginListening = () => {
    setNoticeMessage(null);
    setShowSettingsLink(false);
    setPartialText("");
    setVoiceState("LISTENING");

    let finalHandled = false;
    stopFnRef.current = SpeechToTextService.start(language, {
      onResult: (text, isFinal) => {
        setPartialText(text);
        if (isFinal && text.trim() && !finalHandled) {
          finalHandled = true;
          stopListening();
          handleSendQuery(text);
        }
      },
      onEnd: () => {
        // if we got a partial but no explicit final, submit what we have
        setPartialText((current) => {
          if (!finalHandled && current.trim()) {
            finalHandled = true;
            handleSendQuery(current);
          }
          return "";
        });
        if (stopFnRef.current) {
          stopFnRef.current = null;
        }
        setVoiceState((s) => (s === "LISTENING" ? "IDLE" : s));
      },
      onError: (code) => {
        stopFnRef.current = null;
        if (code === "not-allowed" || code === "permission") {
          permissionDeniedRef.current = true;
          setShowSettingsLink(true);
          setNoticeMessage(
            language === "ta"
              ? "மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. அமைப்புகளில் இதை இயக்கவும்."
              : language === "hi"
              ? "माइक्रोफ़ोन अनुमति अस्वीकृत। कृपया सेटिंग्स में इसे सक्षम करें।"
              : "Microphone permission denied. Please enable it in Settings."
          );
        } else {
          setNoticeMessage(localizedError());
        }
        setVoiceState("ERROR");
      },
    });
  };

  const handleMicPress = async () => {
    // Toggle off if already listening
    if (voiceState === "LISTENING") {
      stopListening();
      return;
    }
    if (voiceState === "PROCESSING" || voiceState === "RESPONDING") return;

    // Not supported in this environment (web preview / Expo Go)
    if (!SpeechToTextService.isSupported()) {
      setNoticeMessage(SpeechToTextService.getFallbackMessage(language));
      setShowSettingsLink(false);
      return;
    }

    const granted = await SpeechToTextService.requestPermission();
    if (!granted) {
      setShowSettingsLink(true);
      setNoticeMessage(
        language === "ta"
          ? "மைக்ரோஃபோன் அனுமதி தேவை. அமைப்புகளில் இயக்கவும்."
          : language === "hi"
          ? "माइक्रोफ़ोन अनुमति आवश्यक है। सेटिंग्स में सक्षम करें।"
          : "Microphone permission is required. Please enable it in Settings."
      );
      return;
    }
    beginListening();
  };

  const handleSpeakLastResponse = async (text: string, msgLang: LanguageCode) => {
    setVoiceState("RESPONDING");
    const result = await TextToSpeechService.speak(text, msgLang);
    if (!result.spoken && result.reason === "no-voice") {
      setNoticeMessage(noVoiceMessage(msgLang));
    }
    setVoiceState("IDLE");
  };

  const stateLabel = (): string => {
    switch (voiceState) {
      case "LISTENING":
        return t.voice.listening || "Listening…";
      case "PROCESSING":
        return language === "ta" ? "செயலாக்கம்…" : language === "hi" ? "प्रोसेसिंग…" : "Processing…";
      case "RESPONDING":
        return language === "ta" ? "பதிலளிக்கிறது…" : language === "hi" ? "उत्तर दे रहा है…" : "Responding…";
      case "ERROR":
        return language === "ta" ? "பிழை" : language === "hi" ? "त्रुटि" : "Error";
      default:
        return "";
    }
  };

  const isBusy = voiceState === "PROCESSING" || voiceState === "RESPONDING";

  return (
    <View style={styles.root}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScreenContainer hasBottomNav scrollable={false}>
          <Header
            title={t.voice.title}
            showLanguage
            showNotification
            onLanguagePress={() => setShowLangModal(true)}
          />

          {/* Live state indicator */}
          {voiceState !== "IDLE" && (
            <View
              testID="voice-state-indicator"
              style={[
                styles.stateBar,
                voiceState === "LISTENING" && styles.stateBarListening,
                voiceState === "ERROR" && styles.stateBarError,
              ]}
            >
              {voiceState === "PROCESSING" || voiceState === "RESPONDING" ? (
                <ActivityIndicator size="small" color={colors.brandPrimary} />
              ) : (
                <MaterialCommunityIcons
                  name={
                    voiceState === "LISTENING"
                      ? "microphone"
                      : voiceState === "ERROR"
                      ? "alert-circle-outline"
                      : "robot"
                  }
                  size={18}
                  color={voiceState === "ERROR" ? colors.error : colors.brandPrimary}
                />
              )}
              <Text style={styles.stateText}>{stateLabel()}</Text>
              {voiceState === "LISTENING" && !!partialText && (
                <Text style={styles.partialText} numberOfLines={1}>
                  “{partialText}”
                </Text>
              )}
            </View>
          )}

          {noticeMessage ? (
            <View style={styles.noticeBanner} testID="voice-notice">
              <MaterialCommunityIcons name="information-outline" size={20} color={colors.info} />
              <View style={{ flex: 1 }}>
                <Text style={styles.noticeText}>{noticeMessage}</Text>
                {showSettingsLink && Platform.OS !== "web" && (
                  <TouchableOpacity
                    testID="voice-open-settings"
                    onPress={() => Linking.openSettings()}
                    style={styles.settingsLink}
                  >
                    <MaterialCommunityIcons name="cog-outline" size={14} color={colors.brandPrimary} />
                    <Text style={styles.settingsLinkText}>
                      {language === "ta" ? "அமைப்புகளை திற" : language === "hi" ? "सेटिंग्स खोलें" : "Open Settings"}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
              <TouchableOpacity onPress={() => setNoticeMessage(null)}>
                <MaterialCommunityIcons name="close" size={18} color={colors.onSurfaceTertiary} />
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Conversation Chat */}
          <ScrollView
            ref={scrollRef}
            style={styles.chatScroll}
            contentContainerStyle={styles.chatContent}
            showsVerticalScrollIndicator={false}
          >
            {messages.map((m) => {
              const isUser = m.sender === "user";
              return (
                <View
                  key={m.id}
                  testID={isUser ? "voice-user-message" : "voice-assistant-message"}
                  style={[styles.msgBubble, isUser ? styles.userBubble : styles.assistantBubble]}
                >
                  {!isUser && (
                    <View style={styles.assistantHeader}>
                      <MaterialCommunityIcons name="robot" size={16} color={colors.brandPrimary} />
                      <Text style={styles.assistantTag}>Assistant</Text>
                    </View>
                  )}
                  <Text
                    style={[styles.msgText, isUser ? styles.userMsgText : styles.assistantMsgText]}
                  >
                    {m.text}
                  </Text>

                  {!isUser && (
                    <View style={styles.msgActions}>
                      <TouchableOpacity
                        onPress={() => handleSpeakLastResponse(m.text, m.lang || language)}
                        style={styles.actionPill}
                        testID="voice-repeat-btn"
                      >
                        <MaterialCommunityIcons name="volume-high" size={16} color={colors.brandPrimary} />
                        <Text style={styles.actionPillText}>{t.voice.repeatResponse}</Text>
                      </TouchableOpacity>

                      {m.action === "start_booking" && (
                        <TouchableOpacity
                          onPress={() => router.push("/booking/centre" as any)}
                          style={[styles.actionPill, styles.actionPillPrimary]}
                          testID="voice-start-booking-btn"
                        >
                          <MaterialCommunityIcons name="calendar-plus" size={16} color="#FFFFFF" />
                          <Text style={[styles.actionPillText, { color: "#FFFFFF" }]}>
                            {t.home.bookProcurement}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>

          {/* Quick Prompts Chips */}
          <View style={styles.promptSection}>
            <Text style={styles.promptTitle}>{t.voice.suggestions}:</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.promptScroll}
            >
              {quickPrompts.map((p, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.promptChip}
                  onPress={() => handleSendQuery(p)}
                  activeOpacity={0.7}
                  testID={`voice-prompt-${idx}`}
                >
                  <Text style={styles.promptChipText}>{p}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Voice Input & Mic Controls */}
          <View style={styles.controlsRow}>
            <TouchableOpacity
              style={[styles.micBtn, voiceState === "LISTENING" && styles.micBtnListening]}
              onPress={handleMicPress}
              activeOpacity={0.8}
              accessibilityLabel="Microphone"
              testID="voice-mic-btn"
            >
              <MaterialCommunityIcons
                name={voiceState === "LISTENING" ? "microphone" : "microphone-outline"}
                size={28}
                color="#FFFFFF"
              />
            </TouchableOpacity>

            <View style={styles.inputBox}>
              <TextInput
                style={styles.textInput}
                placeholder={t.voice.typePlaceholder}
                placeholderTextColor={colors.onSurfaceTertiary}
                value={queryInput}
                onChangeText={setQueryInput}
                onSubmitEditing={() => handleSendQuery(queryInput)}
                returnKeyType="send"
                editable={!isBusy}
                testID="voice-text-input"
              />
              <TouchableOpacity
                onPress={() => handleSendQuery(queryInput)}
                disabled={!queryInput.trim() || isBusy}
                style={[styles.sendBtn, (!queryInput.trim() || isBusy) && { opacity: 0.5 }]}
                testID="voice-send-btn"
              >
                <MaterialCommunityIcons name="send" size={20} color={colors.brandPrimary} />
              </TouchableOpacity>
            </View>
          </View>

          {(language === "ta" || language === "hi") && (
            <View style={styles.voiceHintRow} testID="voice-install-hint">
              <MaterialCommunityIcons name="lightbulb-on-outline" size={13} color={colors.onSurfaceTertiary} />
              <Text style={styles.voiceHintText} numberOfLines={2}>
                {language === "ta"
                  ? "குரல் ஒலிக்கவில்லையா? அமைப்புகள் → மொழிகள் → உரை-க்கு-பேச்சு-ல் தமிழ் (ta-IN) நிறுவவும்."
                  : "आवाज़ नहीं सुनाई दी? सेटिंग्स → भाषाएँ → टेक्स्ट-टू-स्पीच में हिंदी (hi-IN) इंस्टॉल करें।"}
              </Text>
            </View>
          )}
        </ScreenContainer>
      </KeyboardAvoidingView>

      <BottomTabBar />
      <LanguageModal visible={showLangModal} onClose={() => setShowLangModal(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  stateBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.brandTertiary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  stateBarListening: {
    backgroundColor: "#E8F5E9",
  },
  stateBarError: {
    backgroundColor: "#FFEBEE",
  },
  stateText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.onSurface,
  },
  partialText: {
    flex: 1,
    fontSize: 12,
    color: colors.onSurfaceSecondary,
    fontStyle: "italic",
  },
  noticeBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E1F5FE",
    padding: spacing.sm + 4,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: "#B3E5FC",
  },
  noticeText: {
    fontSize: 12,
    color: colors.info,
    fontWeight: "500",
  },
  settingsLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 6,
  },
  settingsLinkText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.brandPrimary,
  },
  chatScroll: {
    flex: 1,
  },
  chatContent: {
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  msgBubble: {
    maxWidth: "85%",
    padding: spacing.md,
    borderRadius: borderRadius.lg,
  },
  userBubble: {
    alignSelf: "flex-end",
    backgroundColor: colors.brandPrimary,
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    alignSelf: "flex-start",
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: colors.border,
    borderBottomLeftRadius: 4,
  },
  assistantHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 4,
  },
  assistantTag: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.brandPrimary,
  },
  msgText: {
    fontSize: 14,
    lineHeight: 20,
  },
  userMsgText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  assistantMsgText: {
    color: colors.onSurface,
  },
  msgActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  actionPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
    gap: 4,
  },
  actionPillPrimary: {
    backgroundColor: colors.brandPrimary,
  },
  actionPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.brandPrimary,
  },
  promptSection: {
    marginVertical: spacing.xs,
  },
  promptTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.onSurfaceTertiary,
    marginBottom: 4,
    textTransform: "uppercase",
  },
  promptScroll: {
    gap: spacing.xs,
    paddingBottom: 4,
  },
  promptChip: {
    backgroundColor: colors.brandTertiary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    flexShrink: 0,
  },
  promptChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.onBrandTertiary,
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
  },
  micBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.brandPrimary,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: colors.brandPrimary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  micBtnListening: {
    backgroundColor: colors.error,
  },
  inputBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 48,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: colors.onSurface,
    paddingVertical: 0,
  },
  sendBtn: {
    padding: 6,
  },
});
