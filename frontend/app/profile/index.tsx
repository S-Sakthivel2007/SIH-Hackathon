import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/src/components/ScreenContainer";
import { Header } from "@/src/components/Header";
import { BottomTabBar } from "@/src/components/BottomTabBar";
import { Button } from "@/src/components/Button";
import { LanguageModal } from "@/src/components/LanguageModal";
import { useAuth } from "@/src/contexts/AuthContext";
import { useFarmer } from "@/src/contexts/FarmerContext";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { colors, spacing, borderRadius } from "@/src/constants/theme";

export default function ProfileScreen() {
  const router = useRouter();
  const { logout } = useAuth();
  const { farmer } = useFarmer();
  const { t, language } = useLanguage();

  const [showLangModal, setShowLangModal] = useState(false);

  const handleLogout = () => {
    Alert.alert(t.auth.logout, t.auth.logoutConfirm, [
      { text: t.common.cancel, style: "cancel" },
      {
        text: t.auth.logout,
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/auth/login" as any);
        },
      },
    ]);
  };

  const langLabel = language === "ta" ? "தமிழ்" : language === "hi" ? "हिन्दी" : "English";

  return (
    <View style={styles.root}>
      <ScreenContainer hasBottomNav>
        <Header title={t.profile.title} showNotification />

        {/* Profile Card Header */}
        <View style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitial}>
              {farmer?.name ? farmer.name.charAt(0).toUpperCase() : "F"}
            </Text>
          </View>
          <Text style={styles.farmerName}>{farmer?.name || "Farmer Name"}</Text>
          <View style={styles.idBadge}>
            <MaterialCommunityIcons name="badge-account-horizontal" size={16} color={colors.onBrandTertiary} />
            <Text style={styles.idBadgeText}>{farmer?.farmer_id || "FRM10001"}</Text>
          </View>
        </View>

        {/* Details Section */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Farmer Details</Text>

          <View style={styles.infoRow}>
            <View style={styles.iconBox}>
              <MaterialCommunityIcons name="phone" size={18} color={colors.brandPrimary} />
            </View>
            <View style={styles.infoCol}>
              <Text style={styles.infoKey}>{t.profile.mobile}</Text>
              <Text style={styles.infoVal}>{farmer?.mobile_number || "—"}</Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.iconBox}>
              <MaterialCommunityIcons name="email" size={18} color={colors.brandPrimary} />
            </View>
            <View style={styles.infoCol}>
              <Text style={styles.infoKey}>{t.profile.email}</Text>
              <Text style={styles.infoVal}>{farmer?.email || "—"}</Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.iconBox}>
              <MaterialCommunityIcons name="home-city" size={18} color={colors.brandPrimary} />
            </View>
            <View style={styles.infoCol}>
              <Text style={styles.infoKey}>{t.profile.village}</Text>
              <Text style={styles.infoVal}>{farmer?.village || "—"}</Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.iconBox}>
              <MaterialCommunityIcons name="map-marker" size={18} color={colors.brandPrimary} />
            </View>
            <View style={styles.infoCol}>
              <Text style={styles.infoKey}>{t.profile.district}</Text>
              <Text style={styles.infoVal}>{farmer?.district || "—"}</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.infoRow}
            onPress={() => setShowLangModal(true)}
          >
            <View style={styles.iconBox}>
              <MaterialCommunityIcons name="translate" size={18} color={colors.brandPrimary} />
            </View>
            <View style={styles.infoCol}>
              <Text style={styles.infoKey}>{t.profile.language}</Text>
              <Text style={styles.infoVal}>{langLabel}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={20} color={colors.onSurfaceTertiary} />
          </TouchableOpacity>
        </View>

        {/* Actions List */}
        <View style={styles.actionList}>
          <Button
            title={t.profile.editProfile}
            onPress={() => router.push("/profile/edit" as any)}
            icon="account-edit"
            variant="outline"
            size="lg"
            style={styles.actionBtn}
          />

          <Button
            title={t.profile.helpAndSupport}
            onPress={() => router.push("/help" as any)}
            icon="help-circle-outline"
            variant="outline"
            size="lg"
            style={styles.actionBtn}
          />

          <Button
            title={t.auth.logout}
            onPress={handleLogout}
            variant="danger"
            icon="logout"
            size="lg"
            style={styles.actionBtn}
          />
        </View>
      </ScreenContainer>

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
  profileCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  avatarInitial: {
    fontSize: 28,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  farmerName: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.onSurface,
    marginBottom: 4,
  },
  idBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.brandTertiary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
    gap: 4,
  },
  idBadgeText: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.onBrandTertiary,
  },
  sectionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.onSurfaceSecondary,
    textTransform: "uppercase",
    marginBottom: spacing.md,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  infoCol: {
    flex: 1,
  },
  infoKey: {
    fontSize: 11,
    color: colors.onSurfaceTertiary,
  },
  infoVal: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.onSurface,
    marginTop: 2,
  },
  actionList: {
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  actionBtn: {
    width: "100%",
  },
});