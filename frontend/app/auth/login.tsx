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
import { LanguageModal } from "@/src/components/LanguageModal";
import { colors, spacing, borderRadius } from "@/src/constants/theme";

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const { t, language } = useLanguage();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showLangModal, setShowLangModal] = useState(false);

  const handleLogin = async () => {
    setErrorMessage(null);
    if (!email.trim()) {
      setErrorMessage(t.auth.emailRequired);
      return;
    }
    if (!password) {
      setErrorMessage(t.auth.passwordMin);
      return;
    }

    setLoading(true);
    try {
      const res = await login({ email: email.trim(), password });
      if (res.success) {
        router.replace("/home" as any);
      } else {
        setErrorMessage(res.message || t.errors.invalidLogin);
      }
    } catch (err: any) {
      setErrorMessage(err.message || t.errors.invalidLogin);
    } finally {
      setLoading(false);
    }
  };

  const langLabel = language === "ta" ? "தமிழ்" : language === "hi" ? "हिन्दी" : "English";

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
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={() => setShowLangModal(true)}
            style={styles.langPickerBtn}
            accessibilityLabel="Switch Language"
          >
            <MaterialCommunityIcons name="translate" size={16} color={colors.brandPrimary} />
            <Text style={styles.langPickerText}>{langLabel}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.brandHero}>
          <View style={styles.heroLogo}>
            <MaterialCommunityIcons name="sprout" size={44} color="#FFFFFF" />
          </View>
          <Text style={styles.appName}>FARMER CONNECT</Text>
          <Text style={styles.title}>{t.auth.loginTitle}</Text>
          <Text style={styles.subtitle}>{t.auth.loginSubtitle}</Text>
        </View>

        {errorMessage ? (
          <View style={styles.errorBanner}>
            <MaterialCommunityIcons name="alert-circle" size={20} color={colors.error} />
            <Text style={styles.errorBannerText}>{errorMessage}</Text>
          </View>
        ) : null}

        <View style={styles.formCard}>
          <Input
            label={t.auth.email}
            placeholder="farmer@example.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            icon="email-outline"
            required
          />

          <Input
            label={t.auth.password}
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            isPassword
            icon="lock-outline"
            required
          />

          <TouchableOpacity
            onPress={() => router.push("/auth/forgot-password" as any)}
            style={styles.forgotBtn}
          >
            <Text style={styles.forgotText}>{t.auth.forgotPassword}</Text>
          </TouchableOpacity>

          <Button
            title={t.auth.loginBtn}
            onPress={handleLogin}
            loading={loading}
            loadingText={t.auth.signingIn}
            size="lg"
            style={styles.submitBtn}
          />
        </View>

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>{t.auth.dontHaveAccount}</Text>
          <TouchableOpacity onPress={() => router.push("/auth/signup" as any)}>
            <Text style={styles.footerLink}> {t.auth.signupBtn}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <LanguageModal visible={showLangModal} onClose={() => setShowLangModal(false)} />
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
    justifyContent: "center",
  },
  topBar: {
    alignItems: "flex-end",
    marginBottom: spacing.md,
  },
  langPickerBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.brandTertiary,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  langPickerText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.onBrandTertiary,
  },
  brandHero: {
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  heroLogo: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.brandPrimary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  appName: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.brandPrimary,
    letterSpacing: 2,
    marginBottom: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: colors.onSurface,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    color: colors.onSurfaceTertiary,
    textAlign: "center",
    marginTop: 4,
    paddingHorizontal: spacing.md,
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
  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  forgotBtn: {
    alignSelf: "flex-end",
    marginBottom: spacing.lg,
    paddingVertical: 4,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.brandPrimary,
  },
  submitBtn: {
    marginTop: spacing.xs,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: spacing.xl,
  },
  footerText: {
    fontSize: 14,
    color: colors.onSurfaceTertiary,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.brandPrimary,
  },
});