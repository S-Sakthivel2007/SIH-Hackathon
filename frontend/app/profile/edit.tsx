import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/src/components/ScreenContainer";
import { Header } from "@/src/components/Header";
import { Input } from "@/src/components/Input";
import { Button } from "@/src/components/Button";
import { useFarmer } from "@/src/contexts/FarmerContext";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { colors, spacing, borderRadius } from "@/src/constants/theme";
import { LanguageCode } from "@/src/types";

export default function EditProfileScreen() {
  const router = useRouter();
  const { farmer, updateProfile } = useFarmer();
  const { t, language, setLanguage } = useLanguage();

  const [name, setName] = useState(farmer?.name || "");
  const [mobile, setMobile] = useState(farmer?.mobile_number || "");
  const [village, setVillage] = useState(farmer?.village || "");
  const [district, setDistrict] = useState(farmer?.district || "");
  const [selectedLang, setSelectedLang] = useState<LanguageCode>(farmer?.preferred_language || language);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const languages: { code: LanguageCode; label: string }[] = [
    { code: "en", label: "English" },
    { code: "ta", label: "தமிழ்" },
    { code: "hi", label: "हिन्दी" },
  ];

  const handleSave = async () => {
    setErrorMessage(null);
    if (!name.trim()) {
      setErrorMessage(t.auth.nameRequired);
      return;
    }
    if (!mobile.trim()) {
      setErrorMessage(t.auth.mobileRequired);
      return;
    }
    if (!village.trim() || !district.trim()) {
      setErrorMessage("Village and District are required.");
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        mobile_number: mobile.trim(),
        village: village.trim(),
        district: district.trim(),
        preferred_language: selectedLang,
      });
      await setLanguage(selectedLang);
      Alert.alert(t.common.success, t.profile.profileUpdated, [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (err: any) {
      setErrorMessage(err.message || t.errors.databaseError);
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: colors.surface }}
    >
      <ScreenContainer scrollable={false}>
        <Header title={t.profile.editProfile} showBack />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {errorMessage ? (
            <View style={styles.errorBanner}>
              <MaterialCommunityIcons name="alert-circle" size={20} color={colors.error} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <Input
              label={t.auth.fullName}
              value={name}
              onChangeText={setName}
              icon="account-outline"
              required
            />

            <Input
              label={t.profile.mobile}
              value={mobile}
              onChangeText={setMobile}
              keyboardType="phone-pad"
              icon="phone-outline"
              required
            />

            <Input
              label={t.profile.email}
              value={farmer?.email || ""}
              editable={false}
              icon="email-outline"
              style={{ backgroundColor: colors.surfaceSecondary, color: colors.onSurfaceTertiary }}
            />

            <Input
              label={t.profile.village}
              value={village}
              onChangeText={setVillage}
              icon="home-city-outline"
              required
            />

            <Input
              label={t.profile.district}
              value={district}
              onChangeText={setDistrict}
              icon="map-marker-outline"
              required
            />

            <Text style={styles.langLabel}>{t.profile.language}</Text>
            <View style={styles.langRow}>
              {languages.map((l) => {
                const isSel = selectedLang === l.code;
                return (
                  <TouchableOpacity
                    key={l.code}
                    style={[styles.langChip, isSel && styles.langChipSelected]}
                    onPress={() => setSelectedLang(l.code)}
                  >
                    <Text style={[styles.langChipText, isSel && styles.langChipTextSelected]}>
                      {l.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.footer}>
            <Button
              title={t.profile.saveChanges}
              onPress={handleSave}
              loading={saving}
              loadingText={t.profile.saving}
              size="lg"
              icon="content-save-outline"
            />
          </View>
        </ScrollView>
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: spacing.xl,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFEBEE",
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  errorText: {
    color: colors.error,
    fontSize: 13,
    fontWeight: "600",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  langLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.onSurface,
    marginBottom: spacing.sm,
  },
  langRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  langChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceSecondary,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  langChipSelected: {
    backgroundColor: colors.brandTertiary,
    borderColor: colors.brandPrimary,
  },
  langChipText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.onSurface,
  },
  langChipTextSelected: {
    color: colors.onBrandTertiary,
    fontWeight: "800",
  },
  footer: {
    marginTop: spacing.lg,
  },
});