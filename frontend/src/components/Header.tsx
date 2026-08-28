import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { colors, spacing, borderRadius } from "../constants/theme";
import { useLanguage } from "../contexts/LanguageContext";
import { useNotifications } from "../contexts/NotificationContext";

interface HeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  showLanguage?: boolean;
  showNotification?: boolean;
  onLanguagePress?: () => void;
}

export const Header = ({
  title,
  subtitle,
  showBack = false,
  showLanguage = false,
  showNotification = false,
  onLanguagePress,
}: HeaderProps) => {
  const router = useRouter();
  const { language } = useLanguage();
  const { unreadCount } = useNotifications();

  const langLabel = language === "ta" ? "தமிழ்" : language === "hi" ? "हिन्दी" : "EN";

  return (
    <View style={styles.header}>
      <View style={styles.leftRow}>
        {showBack && (
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityLabel="Go back"
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.onSurface} />
          </TouchableOpacity>
        )}
        <View style={styles.titleContainer}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.rightRow}>
        {showLanguage && (
          <TouchableOpacity
            onPress={onLanguagePress}
            style={styles.langBadge}
            accessibilityLabel="Change Language"
            testID="header-language-btn"
          >
            <MaterialCommunityIcons name="translate" size={16} color={colors.brandPrimary} />
            <Text style={styles.langText}>{langLabel}</Text>
          </TouchableOpacity>
        )}

        {showNotification && (
          <TouchableOpacity
            onPress={() => router.push("/notifications")}
            style={styles.notifBtn}
            accessibilityLabel="Notifications"
          >
            <MaterialCommunityIcons name="bell-outline" size={22} color={colors.onSurface} />
            {unreadCount > 0 && (
              <View style={styles.badgePill}>
                <Text style={styles.badgeCount}>
                  {unreadCount > 9 ? "9+" : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
    marginBottom: spacing.sm,
  },
  leftRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.sm,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.onSurface,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    color: colors.onSurfaceTertiary,
    marginTop: 2,
  },
  rightRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  langBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.brandTertiary,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 6,
    borderRadius: borderRadius.pill,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  langText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.onBrandTertiary,
  },
  notifBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  badgePill: {
    position: "absolute",
    top: 4,
    right: 4,
    backgroundColor: colors.error,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  badgeCount: {
    color: colors.onError,
    fontSize: 10,
    fontWeight: "700",
  },
});