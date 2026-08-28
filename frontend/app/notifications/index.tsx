import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { useFocusEffect } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/src/components/ScreenContainer";
import { Header } from "@/src/components/Header";
import { BottomTabBar } from "@/src/components/BottomTabBar";
import { useNotifications } from "@/src/contexts/NotificationContext";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { colors, spacing, borderRadius } from "@/src/constants/theme";
import { AppNotification } from "@/src/types";

export default function NotificationsScreen() {
  const { t } = useLanguage();
  const {
    notifications,
    unreadCount,
    loading,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshNotifications();
    }, [])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshNotifications();
    setRefreshing(false);
  };

  const renderItem = ({ item }: { item: AppNotification }) => {
    const isUnread = !item.read;
    return (
      <TouchableOpacity
        style={[styles.card, isUnread && styles.cardUnread]}
        onPress={() => isUnread && markAsRead(item.id)}
        activeOpacity={0.8}
      >
        <View style={styles.iconBox}>
          <MaterialCommunityIcons
            name={item.type === "BOOKING_CANCELLED" ? "calendar-remove" : "calendar-check"}
            size={22}
            color={item.type === "BOOKING_CANCELLED" ? colors.error : colors.brandPrimary}
          />
        </View>

        <View style={styles.cardBody}>
          <View style={styles.topRow}>
            <Text style={[styles.title, isUnread && styles.titleUnread]}>{item.title}</Text>
            {isUnread && (
              <View style={styles.newBadge}>
                <Text style={styles.newBadgeText}>{t.notifications.unreadBadge}</Text>
              </View>
            )}
          </View>
          <Text style={styles.message}>{item.message}</Text>
          <Text style={styles.time}>
            {new Date(item.created_at).toLocaleString()}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.root}>
      <ScreenContainer hasBottomNav scrollable={false}>
        <Header title={t.notifications.title} />

        {unreadCount > 0 && (
          <View style={styles.actionRow}>
            <TouchableOpacity onPress={markAllAsRead} style={styles.markAllBtn}>
              <MaterialCommunityIcons name="check-all" size={18} color={colors.brandPrimary} />
              <Text style={styles.markAllText}>{t.notifications.markAllRead}</Text>
            </TouchableOpacity>
          </View>
        )}

        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={colors.brandPrimary} />
          </View>
        ) : (
          <FlatList
            data={notifications}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshing={refreshing}
            onRefresh={handleRefresh}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <MaterialCommunityIcons
                  name="bell-sleep-outline"
                  size={48}
                  color={colors.onSurfaceTertiary}
                />
                <Text style={styles.emptyText}>{t.notifications.noNotifications}</Text>
              </View>
            }
          />
        )}
      </ScreenContainer>
      <BottomTabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginBottom: spacing.sm,
  },
  markAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 4,
  },
  markAllText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.brandPrimary,
  },
  listContent: {
    paddingBottom: 90,
  },
  card: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  cardUnread: {
    borderColor: colors.brandPrimary,
    backgroundColor: "#F9FCF8",
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.sm,
  },
  cardBody: {
    flex: 1,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 2,
  },
  title: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.onSurface,
    flex: 1,
  },
  titleUnread: {
    fontWeight: "800",
    color: colors.onSurface,
  },
  newBadge: {
    backgroundColor: colors.brandPrimary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: borderRadius.pill,
  },
  newBadgeText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  message: {
    fontSize: 13,
    color: colors.onSurfaceSecondary,
    lineHeight: 18,
  },
  time: {
    fontSize: 11,
    color: colors.onSurfaceTertiary,
    marginTop: 4,
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing["3xl"],
  },
  emptyText: {
    fontSize: 14,
    color: colors.onSurfaceTertiary,
    marginTop: spacing.sm,
  },
});