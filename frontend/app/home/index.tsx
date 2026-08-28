import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/src/components/ScreenContainer";
import { Header } from "@/src/components/Header";
import { BottomTabBar } from "@/src/components/BottomTabBar";
import { Badge } from "@/src/components/Badge";
import { Button } from "@/src/components/Button";
import { LanguageModal } from "@/src/components/LanguageModal";
import { useAuth } from "@/src/contexts/AuthContext";
import { useFarmer } from "@/src/contexts/FarmerContext";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { QueueService } from "@/src/services/QueueService";
import { HelplineService } from "@/src/services/HelplineAndOtherServices";
import { colors, spacing, borderRadius } from "@/src/constants/theme";
import { QueueStatusResponse } from "@/src/types";

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { farmer, refreshProfile } = useFarmer();
  const { t } = useLanguage();

  const [queueData, setQueueData] = useState<QueueStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showLangModal, setShowLangModal] = useState(false);
  const [helplineNumber, setHelplineNumber] = useState("+91 98765 43210");

  const loadData = async () => {
    try {
      const [qRes, hlNum] = await Promise.all([
        QueueService.getQueueStatus(),
        HelplineService.getHelplineNumber(),
      ]);
      setQueueData(qRes);
      setHelplineNumber(hlNum);
    } catch (e) {
      console.warn("Failed to load home data", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
      refreshProfile().catch(() => {});
      // Live auto-refresh of the active booking / queue while focused.
      const interval = setInterval(() => loadData(), 20000);
      return () => clearInterval(interval);
    }, [])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
    refreshProfile().catch(() => {});
  };

  const handleCallHelpline = async () => {
    await HelplineService.callHelpline();
  };

  const activeBooking = queueData?.booking;
  const displayName = farmer?.name || user?.name || "Farmer";
  const displayFarmerId = farmer?.farmer_id || user?.farmer_id || "FRM10001";

  return (
    <View style={styles.root}>
      <ScreenContainer
        hasBottomNav
        refreshing={refreshing}
        onRefresh={handleRefresh}
      >
        <Header
          title={`${t.home.greeting}, ${displayName}`}
          subtitle={`${t.home.farmerId}: ${displayFarmerId}`}
          showLanguage
          showNotification
          onLanguagePress={() => setShowLangModal(true)}
        />

        {/* Active Booking Highlight Card */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialCommunityIcons name="ticket-confirmation" size={20} color={colors.brandPrimary} />
            <Text style={styles.sectionTitle}>{t.home.activeBooking}</Text>
          </View>

          {queueData?.has_active_booking && activeBooking ? (
            <TouchableOpacity
              style={styles.activeBookingCard}
              onPress={() => router.push(`/bookings/${activeBooking.id}` as any)}
              activeOpacity={0.85}
            >
              <View style={styles.cardTopRow}>
                <View>
                  <Text style={styles.tokenLabel}>{t.home.token}</Text>
                  <Text style={styles.tokenValue}>{activeBooking.token_number}</Text>
                </View>
                <View style={{ alignItems: "flex-end", gap: 6 }}>
                  <Badge status={activeBooking.status} />
                  {queueData?.approaching && (
                    <View style={styles.approachingPill} testID="home-approaching-pill">
                      <MaterialCommunityIcons name="run-fast" size={12} color="#FFFFFF" />
                      <Text style={styles.approachingPillText}>{t.queue.approachingTitle}</Text>
                    </View>
                  )}
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.detailRow}>
                <View style={styles.detailCol}>
                  <Text style={styles.detailLabel}>{t.home.centre}</Text>
                  <Text style={styles.detailValue} numberOfLines={1}>
                    {activeBooking.centre_name}
                  </Text>
                </View>
                <View style={styles.detailCol}>
                  <Text style={styles.detailLabel}>{t.home.crop}</Text>
                  <Text style={styles.detailValue}>
                    {activeBooking.commodity_name} ({activeBooking.quantity} {activeBooking.quantity_unit})
                  </Text>
                </View>
              </View>

              <View style={styles.detailRow}>
                <View style={styles.detailCol}>
                  <Text style={styles.detailLabel}>{t.home.date}</Text>
                  <Text style={styles.detailValue}>{activeBooking.booking_date}</Text>
                </View>
                <View style={styles.detailCol}>
                  <Text style={styles.detailLabel}>{t.home.time}</Text>
                  <Text style={styles.detailValue}>
                    {activeBooking.start_time} - {activeBooking.end_time}
                  </Text>
                </View>
              </View>

              {/* Queue status banner inside card */}
              <View style={styles.queueBanner}>
                <View style={styles.queueStat}>
                  <Text style={styles.queueStatLabel}>{t.home.currentToken}</Text>
                  <Text style={styles.queueStatValue}>{queueData.current_token || "—"}</Text>
                </View>
                <View style={styles.queueDivider} />
                <View style={styles.queueStat}>
                  <Text style={styles.queueStatLabel}>{t.home.queuePosition}</Text>
                  <Text style={styles.queueStatValue}>
                    {queueData.queue_position ? `#${queueData.queue_position}` : "—"}
                  </Text>
                </View>
                <View style={styles.queueDivider} />
                <View style={styles.queueStat}>
                  <Text style={styles.queueStatLabel}>{t.home.estimatedWait}</Text>
                  <Text style={styles.queueStatValue}>
                    {queueData.estimated_waiting_minutes ?? 0}m
                  </Text>
                </View>
              </View>

              <View style={styles.cardFooter}>
                <Text style={styles.cardFooterLink}>Tap to track live queue & details →</Text>
              </View>
            </TouchableOpacity>
          ) : (
            <View style={styles.emptyBookingCard}>
              <MaterialCommunityIcons name="calendar-blank-outline" size={44} color={colors.onSurfaceTertiary} />
              <Text style={styles.emptyTitle}>{t.home.noActiveBooking}</Text>
              <Text style={styles.emptyDesc}>{t.home.bookProcurementDesc}</Text>
              <Button
                title={t.home.bookProcurement}
                onPress={() => router.push("/booking/centre" as any)}
                icon="plus-circle-outline"
                size="lg"
                style={styles.bookCTA}
              />
            </View>
          )}
        </View>

        {/* Quick Actions Grid */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.home.quickActions}</Text>
          <View style={styles.grid}>
            <TouchableOpacity
              style={styles.gridCard}
              onPress={() => router.push("/booking/centre" as any)}
              activeOpacity={0.7}
            >
              <View style={[styles.gridIconCircle, { backgroundColor: "#E8F5E9" }]}>
                <MaterialCommunityIcons name="calendar-plus" size={26} color={colors.brandPrimary} />
              </View>
              <Text style={styles.gridTitle}>Book Slot</Text>
              <Text style={styles.gridSub}>New Booking</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.gridCard}
              onPress={() => router.push("/queue" as any)}
              activeOpacity={0.7}
            >
              <View style={[styles.gridIconCircle, { backgroundColor: "#FFF8E1" }]}>
                <MaterialCommunityIcons name="account-group-outline" size={26} color={colors.warning} />
              </View>
              <Text style={styles.gridTitle}>{t.home.trackQueue}</Text>
              <Text style={styles.gridSub}>Real-time Wait</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.gridCard}
              onPress={() => router.push("/bookings" as any)}
              activeOpacity={0.7}
            >
              <View style={[styles.gridIconCircle, { backgroundColor: "#E3F2FD" }]}>
                <MaterialCommunityIcons name="history" size={26} color={colors.info} />
              </View>
              <Text style={styles.gridTitle}>{t.home.myBookings}</Text>
              <Text style={styles.gridSub}>Full History</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.gridCard}
              onPress={() => router.push("/voice" as any)}
              activeOpacity={0.7}
            >
              <View style={[styles.gridIconCircle, { backgroundColor: "#F3E5F5" }]}>
                <MaterialCommunityIcons name="microphone" size={26} color="#7B1FA2" />
              </View>
              <Text style={styles.gridTitle}>{t.home.voiceAssistant}</Text>
              <Text style={styles.gridSub}>Speak & Ask</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.gridCard}
              onPress={() => router.push("/centres" as any)}
              activeOpacity={0.7}
            >
              <View style={[styles.gridIconCircle, { backgroundColor: "#E0F2F1" }]}>
                <MaterialCommunityIcons name="map-marker-radius" size={26} color="#00796B" />
              </View>
              <Text style={styles.gridTitle}>{t.home.nearbyCentres}</Text>
              <Text style={styles.gridSub}>Locations</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.gridCard}
              onPress={handleCallHelpline}
              activeOpacity={0.7}
            >
              <View style={[styles.gridIconCircle, { backgroundColor: "#FFEBEE" }]}>
                <MaterialCommunityIcons name="phone" size={26} color={colors.error} />
              </View>
              <Text style={styles.gridTitle}>{t.home.callHelpline}</Text>
              <Text style={styles.gridSub}>{helplineNumber}</Text>
            </TouchableOpacity>
          </View>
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
  section: {
    marginBottom: spacing.xl,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.onSurfaceSecondary,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  activeBookingCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 2,
    borderColor: colors.brandPrimary,
    shadowColor: colors.brandPrimary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  approachingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.brandPrimary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: borderRadius.pill,
  },
  approachingPillText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  tokenLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.brandPrimary,
    letterSpacing: 1,
  },
  tokenValue: {
    fontSize: 32,
    fontWeight: "800",
    color: colors.onSurface,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: spacing.md,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  detailCol: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    color: colors.onSurfaceTertiary,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.onSurface,
    marginTop: 2,
  },
  queueBanner: {
    flexDirection: "row",
    backgroundColor: colors.surfaceSecondary,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginTop: spacing.sm,
    alignItems: "center",
  },
  queueStat: {
    flex: 1,
    alignItems: "center",
  },
  queueDivider: {
    width: 1,
    height: 24,
    backgroundColor: colors.border,
  },
  queueStatLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: colors.onSurfaceTertiary,
    textTransform: "uppercase",
  },
  queueStatValue: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.brandPrimary,
    marginTop: 2,
  },
  cardFooter: {
    alignItems: "center",
    marginTop: spacing.md,
  },
  cardFooterLink: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.brandPrimary,
  },
  emptyBookingCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.onSurface,
    marginTop: spacing.sm,
  },
  emptyDesc: {
    fontSize: 13,
    color: colors.onSurfaceTertiary,
    textAlign: "center",
    marginTop: 4,
    marginBottom: spacing.lg,
  },
  bookCTA: {
    width: "100%",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  gridCard: {
    width: "47.5%",
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 110,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  gridIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  gridTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.onSurface,
    textAlign: "center",
  },
  gridSub: {
    fontSize: 11,
    color: colors.onSurfaceTertiary,
    marginTop: 2,
    textAlign: "center",
  },
});