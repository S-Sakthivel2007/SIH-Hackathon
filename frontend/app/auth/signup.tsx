import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuth } from "@/src/contexts/AuthContext";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { Input } from "@/src/components/Input";
import { Button } from "@/src/components/Button";
import { colors, spacing, borderRadius } from "@/src/constants/theme";
import { LanguageCode } from "@/src/types";

export default function SignupScreen() {
  const router = useRouter();
  const { signup } = useAuth();
  const { t, language, setLanguage } = useLanguage();

  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [village, setVillage] = useState("");
  const [district, setDistrict] = useState("");
  const [selectedLang, setSelectedLang] = useState<LanguageCode>(language);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const languages: { code: LanguageCode; label: string }[] = [
    { code: "en", label: "English" },
    { code: "ta", label: "தமிழ்" },
    { code: "hi", label: "हिन्दी" },
  ];

  const handleSignup = async () => {
    setErrorMessage(null);

    if (!fullName.trim()) {
      setErrorMessage(t.auth.nameRequired);
      return;
    }
    if (!mobileNumber.trim()) {
      setErrorMessage(t.auth.mobileRequired);
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setErrorMessage(t.auth.emailRequired);
      return;
    }
    if (password.length < 8) {
      setErrorMessage(t.auth.passwordMin);
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage(t.auth.passwordMatch);
      return;
    }
    if (!village.trim()) {
      setErrorMessage(t.auth.villageRequired);
      return;
    }
    if (!district.trim()) {
      setErrorMessage(t.auth.districtRequired);
      return;
    }

    setLoading(true);
    try {
      const res = await signup({
        name: fullName.trim(),
        mobile_number: mobileNumber.trim(),
        email: email.trim(),
        password,
        confirm_password: confirmPassword,
        village: village.trim(),
        district: district.trim(),
        preferred_language: selectedLang,
      });

      if (res.success) {
        await setLanguage(selectedLang);
        router.replace("/home" as any);
      } else {
        setErrorMessage(res.message || "Failed to create farmer account.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || t.errors.duplicateEmail);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.keyboardContainer}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
            accessibilityLabel="Go back"
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.onSurface} />
          </TouchableOpacity>
          <Text style={styles.screenTitle}>{t.auth.signupTitle}</Text>
          <View style={{ width: 44 }} />
        </View>

        <Text style={styles.subtitle}>{t.auth.signupSubtitle}</Text>

        {errorMessage ? (
          <View style={styles.errorBanner}>
            <MaterialCommunityIcons name="alert-circle" size={20} color={colors.error} />
            <Text style={styles.errorBannerText}>{errorMessage}</Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <Input
            label={t.auth.fullName}
            placeholder="e.g. Sakthivel Raman"
            value={fullName}
            onChangeText={setFullName}
            icon="account-outline"
            required
          />

          <Input
            label={t.auth.mobileNumber}
            placeholder="e.g. 9876543210"
            value={mobileNumber}
            onChangeText={setMobileNumber}
            keyboardType="phone-pad"
            icon="phone-outline"
            required
          />

          <Input
            label={t.auth.email}
            placeholder="e.g. farmer@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            icon="email-outline"
            required
          />

          <Input
            label={t.auth.password}
            placeholder="Minimum 8 characters"
            value={password}
            onChangeText={setPassword}
            isPassword
            icon="lock-outline"
            required
          />

          <Input
            label={t.auth.confirmPassword}
            placeholder="Re-enter password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            isPassword
            icon="lock-check-outline"
            required
          />

          <View style={styles.row}>
            <View style={{ flex: 1, marginRight: spacing.sm }}>
              <Input
                label={t.auth.village}
                placeholder="e.g. Pasuvanthanai"
                value={village}
                onChangeText={setVillage}
                icon="home-city-outline"
                required
              />
            </View>
            <View style={{ flex: 1 }}>
              <Input
                label={t.auth.district}
                placeholder="e.g. Thoothukudi"
                value={district}
                onChangeText={setDistrict}
                icon="map-marker-outline"
                required
              />
            </View>
          </View>

          <Text style={styles.langSectionLabel}>{t.auth.preferredLanguage}</Text>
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

          <Button
            title={t.auth.signupBtn}
            onPress={handleSignup}
            loading={loading}
            loadingText={t.auth.creatingAccount}
            size="lg"
            style={styles.submitBtn}
          />
        </View>

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>{t.auth.alreadyHaveAccount}</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: 48,
    paddingBottom: spacing["2xl"],
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  screenTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.onSurface,
  },
  subtitle: {
    fontSize: 13,
    color: colors.onSurfaceTertiary,
    textAlign: "center",
    marginBottom: spacing.lg,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFEBEE",
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: "#FFCDD2",
  },
  errorBannerText: {
    color: colors.error,
    fontSize: 13,
    fontWeight: "600",
    flex: 1,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  row: {
    flexDirection: "row",
  },
  langSectionLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.onSurface,
    marginBottom: spacing.sm,
  },
  langRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.lg,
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
  submitBtn: {
    marginTop: spacing.sm,
  },
  footerRow: {
    alignItems: "center",
    marginTop: spacing.xl,
  },
  footerText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.brandPrimary,
  },
});