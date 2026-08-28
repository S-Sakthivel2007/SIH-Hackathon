import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ScreenContainer } from "@/src/components/ScreenContainer";
import { colors, spacing, borderRadius } from "@/src/constants/theme";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { LanguageCode } from "@/src/types";

export default function LanguageScreen() {
  const router = useRouter();
  const { language, setLanguage } = useLanguage();

  const languageOptions: { code: LanguageCode; name: string; native: string; subtitle: string }[] = [
    {
      code: "en",
      name: "English",
      native: "English",
      subtitle: "Procurement Booking & Live Queue",
    },
    {
      code: "ta",
      name: "Tamil",
      native: "தமிழ்",
      subtitle: "கொள்முதல் முன்பதிவு & நேரடி வரிசை",
    },
    {
      code: "hi",
      name: "Hindi",
      native: "हिन्दी",
      subtitle: "फसल खरीद स्लॉट बुकिंग और लाइव कतार",
    },
  ];

  const handleChoose = async (code: LanguageCode) => {
    await setLanguage(code);
    await AsyncStorage.setItem("@farmer_connect_lang_selected", "true");
    router.replace("/auth/login" as any);
  };

  return (
    <ScreenContainer scrollable={false}>
      <View style={styles.header}>
        <View style={styles.iconCircle}>
          <MaterialCommunityIcons name="translate" size={36} color={colors.brandPrimary} />
        </View>
        <Text style={styles.title}>Select Your Language</Text>
        <Text style={styles.titleNative}>உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்</Text>
        <Text style={styles.titleHindi}>अपनी भाषा चुनें</Text>
      </View>

      <View style={styles.cardContainer}>
        {languageOptions.map((opt) => {
          const isSelected = language === opt.code;
          return (
            <TouchableOpacity
              key={opt.code}
              style={[styles.langCard, isSelected && styles.langCardSelected]}
              onPress={() => handleChoose(opt.code)}
              activeOpacity={0.8}
            >
              <View style={styles.cardLeft}>
                <Text style={[styles.nativeName, isSelected && styles.nativeNameSelected]}>
                  {opt.native}
                </Text>
                <Text style={styles.engName}>{opt.name}</Text>
                <Text style={styles.subtitle}>{opt.subtitle}</Text>
              </View>
              <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                {isSelected && <View style={styles.radioInner} />}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: "center",
    marginTop: spacing.xl,
    marginBottom: spacing["2xl"],
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.brandTertiary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.onSurface,
    marginBottom: 4,
  },
  titleNative: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.brandPrimary,
    marginBottom: 2,
  },
  titleHindi: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.onSurfaceSecondary,
  },
  cardContainer: {
    gap: spacing.md,
  },
  langCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 2,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  langCardSelected: {
    borderColor: colors.brandPrimary,
    backgroundColor: "#F4FAF0",
  },
  cardLeft: {
    flex: 1,
  },
  nativeName: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.onSurface,
  },
  nativeNameSelected: {
    color: colors.brandPrimary,
  },
  engName: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.onSurfaceTertiary,
    marginTop: 2,
  },
  subtitle: {
    fontSize: 12,
    color: colors.onSurfaceTertiary,
    marginTop: 4,
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
  },
  radioCircleSelected: {
    borderColor: colors.brandPrimary,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.brandPrimary,
  },
});