import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/src/components/ScreenContainer";
import { Header } from "@/src/components/Header";
import { BottomTabBar } from "@/src/components/BottomTabBar";
import { Badge } from "@/src/components/Badge";
import { Button } from "@/src/components/Button";
import { BookingService } from "@/src/services/BookingService";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { colors, spacing, borderRadius } from "@/src/constants/theme";
import { Booking } from "@/src/types";

type TabType = "ACTIVE" | "UPCOMING" | "COMPLETED" | "CANCELLED";

export default function BookingsScreen() {
  const router = useRouter();
  const { t } = useLanguage();

  const [activeTab, setActiveTab] = useState<TabType>("ACTIVE");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadBookings = async () => {
    try {
      const data = await BookingService.getMyBookings();
      setBookings(data);
    } catch (e) {
      console.warn("Failed to load bookings", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadBookings();
    }, [])
  );

  const filteredBookings = bookings.filter((b) => {
    if (activeTab === "ACTIVE") {
      return ["BOOKED", "QUEUE_ASSIGNED", "APPROACHING", "ARRIVED", "WAITING", "PROCESSING"].includes(b.status);
    }
    if (activeTab === "UPCOMING") {
      return b.status === "BOOKED";
    }
    if (activeTab === "COMPLETED") {
      return b.status === "COMPLETED";
    }
    if (activeTab === "CANCELLED") {
      return b.status === "CANCELLED";
    }
    return true;
  });

  const tabs: { key: TabType; label: string }[] = [
    { key: "ACTIVE", label: t.myBookings.active },
    { key: "UPCOMING", label: t.myBookings.upcoming },
    { key: "COMPLETED", label: t.myBookings.completed },
    { key: "CANCELLED", label: t.myBookings.cancelled },
  ];

  const renderBookingCard = ({ item }: { item: Booking }) => (
    <TouchableOpacity
      style={styles.bookingCard}
      onPress={() => router.push(`/bookings/${item.id}` as any)}
      activeOpacity={0.8}
    >
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.tokenText}>{item.token_number}</Text>
          <Text style={styles.refText}>{item.booking_reference}</Text>
        </View>
        <Badge status={item.status} />
      </View>

      <View style={styles.cardDivider} />

      <View style={styles.cardRow}>
        <View style={styles.cardCol}>
          <Text style={styles.cardColLabel}>{t.home.centre}</Text>
          <Text style={styles.cardColVal} numberOfLines={1}>
            {item.centre_name || "Procurement Centre"}
          </Text>
        </View>
        <View style={styles.cardCol}>
          <Text style={styles.cardColLabel}>{t.home.crop}</Text>
          <Text style={styles.cardColVal}>
            {item.commodity_name} ({item.quantity} {item.quantity_unit})
          </Text>
        </View>
      </View>

      <View style={styles.cardRow}>
        <View style={styles.cardCol}>
          <Text style={styles.cardColLabel}>{t.home.date}</Text>
          <Text style={styles.cardColVal}>{item.booking_date}</Text>
        </View>
        <View style={styles.cardCol}>
          <Text style={styles.cardColLabel}>{t.home.time}</Text>
          <Text style={styles.cardColVal}>
            {item.start_time} - {item.end_time}
          </Text>
        </View>
      </View>

      <View style={styles.cardBottom}>
        <Text style={styles.viewDetailsText}>{t.myBookings.viewDetails} →</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.root}>
      <ScreenContainer hasBottomNav scrollable={false}>
        <Header title={t.myBookings.title} showNotification />

        {/* Tab Selector */}
        <View style={styles.tabBar}>
          {tabs.map((tab) => {
            const isSelected = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.tabBtn, isSelected && styles.tabBtnActive]}
                onPress={() => setActiveTab(tab.key)}
                activeOpacity={0.7}
              >
                <Text style={[styles.tabBtnText, isSelected && styles.tabBtnTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={colors.brandPrimary} />
          </View>
        ) : (
          <FlatList
            data={filteredBookings}
            keyExtractor={(item) => item.id}
            renderItem={renderBookingCard}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadBookings();
            }}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <MaterialCommunityIcons
                  name="calendar-text-outline"
                  size={48}
                  color={colors.onSurfaceTertiary}
                />
                <Text style={styles.emptyText}>{t.myBookings.noBookings}</Text>
                {activeTab === "ACTIVE" && (
                  <Button
                    title={t.home.bookProcurement}
                    onPress={() => router.push("/booking/centre" as any)}
                    style={{ marginTop: spacing.md }}
                  />
                )}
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
  tabBar: {
    flexDirection: "row",
    backgroundColor: colors.surfaceSecondary,
    borderRadius: borderRadius.md,
    padding: 4,
    marginBottom: spacing.md,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: borderRadius.sm,
  },
  tabBtnActive: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.onSurfaceTertiary,
  },
  tabBtnTextActive: {
    color: colors.brandPrimary,
    fontWeight: "700",
  },
  listContent: {
    paddingBottom: 90,
  },
  bookingCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  tokenText: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.onSurface,
  },
  refText: {
    fontSize: 12,
    color: colors.onSurfaceTertiary,
    marginTop: 2,
  },
  cardDivider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: spacing.md,
  },
  cardRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  cardCol: {
    flex: 1,
  },
  cardColLabel: {
    fontSize: 11,
    color: colors.onSurfaceTertiary,
    textTransform: "uppercase",
  },
  cardColVal: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.onSurface,
    marginTop: 2,
  },
  cardBottom: {
    alignItems: "flex-end",
    marginTop: spacing.xs,
  },
  viewDetailsText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.brandPrimary,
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
    textAlign: "center",
  },
});