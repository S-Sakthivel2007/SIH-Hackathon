import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter, usePathname } from "expo-router";
import { colors, spacing } from "../constants/theme";
import { useLanguage } from "../contexts/LanguageContext";
import { useNotifications } from "../contexts/NotificationContext";

export const BottomTabBar = () => {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { unreadCount } = useNotifications();

  const tabs = [
    {
      key: "home",
      label: t.tabs.home,
      icon: "home-variant",
      activeIcon: "home-variant",
      route: "/home",
    },
    {
      key: "bookings",
      label: t.tabs.bookings,
      icon: "calendar-clock-outline",
      activeIcon: "calendar-clock",
      route: "/bookings",
    },
    {
      key: "voice",
      label: t.tabs.voice,
      icon: "microphone-outline",
      activeIcon: "microphone",
      route: "/voice",
      isSpecial: true,
    },
    {
      key: "notifications",
      label: t.tabs.notifications,
      icon: "bell-outline",
      activeIcon: "bell",
      route: "/notifications",
      badge: unreadCount,
    },
    {
      key: "profile",
      label: t.tabs.profile,
      icon: "account-outline",
      activeIcon: "account",
      route: "/profile",
    },
  ];

  return (
    <View
      style={[
        styles.container,
        {
          paddingBottom: Math.max(insets.bottom, 12),
          height: 64 + Math.max(insets.bottom, 12),
        },
      ]}
    >
      {tabs.map((tab) => {
        const isActive =
          pathname === tab.route || (tab.route === "/home" && pathname === "/");

        if (tab.isSpecial) {
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => router.push(tab.route as any)}
              style={styles.specialTabItem}
              activeOpacity={0.8}
              accessibilityLabel={tab.label}
            >
              <View
                style={[
                  styles.specialIconCircle,
                  isActive && styles.specialIconCircleActive,
                ]}
              >
                <MaterialCommunityIcons
                  name={isActive ? (tab.activeIcon as any) : (tab.icon as any)}
                  size={26}
                  color={colors.onBrandPrimary}
                />
              </View>
              <Text
                style={[
                  styles.specialLabel,
                  isActive && styles.labelActive,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        }

        return (
          <TouchableOpacity
            key={tab.key}
            onPress={() => router.push(tab.route as any)}
            style={styles.tabItem}
            activeOpacity={0.7}
            accessibilityLabel={tab.label}
          >
            <View style={styles.iconWrapper}>
              <MaterialCommunityIcons
                name={isActive ? (tab.activeIcon as any) : (tab.icon as any)}
                size={24}
                color={isActive ? colors.brandPrimary : colors.onSurfaceTertiary}
              />
              {Boolean(tab.badge && tab.badge > 0) && (
                <View style={styles.tabBadge}>
                  <Text style={styles.tabBadgeText}>
                    {tab.badge! > 9 ? "9+" : tab.badge}
                  </Text>
                </View>
              )}
            </View>
            <Text
              style={[
                styles.label,
                isActive && styles.labelActive,
              ]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    paddingHorizontal: spacing.sm,
    alignItems: "center",
    justifyContent: "space-around",
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
      },
      android: {
        elevation: 10,
      },
      web: {
        boxShadow: "0 -2px 10px rgba(0,0,0,0.06)",
      },
    }),
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
  },
  iconWrapper: {
    position: "relative",
  },
  tabBadge: {
    position: "absolute",
    top: -4,
    right: -8,
    backgroundColor: colors.error,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  tabBadgeText: {
    color: colors.onError,
    fontSize: 9,
    fontWeight: "700",
  },
  label: {
    fontSize: 11,
    fontWeight: "500",
    color: colors.onSurfaceTertiary,
    marginTop: 2,
  },
  labelActive: {
    color: colors.brandPrimary,
    fontWeight: "700",
  },
  specialTabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -18,
    minHeight: 52,
  },
  specialIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#FFFFFF",
    ...Platform.select({
      ios: {
        shadowColor: colors.brandPrimary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
      },
      android: {
        elevation: 6,
      },
      web: {
        boxShadow: "0 4px 10px rgba(74, 124, 57, 0.4)",
      },
    }),
  },
  specialIconCircleActive: {
    backgroundColor: colors.brandSecondary,
  },
  specialLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.onSurfaceSecondary,
    marginTop: 2,
  },
});