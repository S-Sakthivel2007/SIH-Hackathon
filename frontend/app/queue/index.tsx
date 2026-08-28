import React, { useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/src/components/ScreenContainer";
import { Header } from "@/src/components/Header";
import { BottomTabBar } from "@/src/components/BottomTabBar";
import { Button } from "@/src/components/Button";
import { QueueService } from "@/src/services/QueueService";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { useNotifications } from "@/src/contexts/NotificationContext";
import { colors, spacing, borderRadius } from "@/src/constants/theme";
import { QueueStatusResponse } from "@/src/types";

const formatClock = (iso?: string | null): string => {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "—";
  }
};

export default function QueueScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { refreshNotifications } = useNotifications();

  const [queue, setQueue] = useState<QueueStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const wasApproaching = useRef(false);

  const loadQueue = async (silent = false) => {
    if (!silent) setLoading((prev) => (queue ? false : prev));
    try {
      const data = await QueueService.getQueueStatus();
      setQueue(data);
      // When the farmer's turn becomes "approaching", the backend creates a
      // reminder notification — refresh the badge so it shows immediately.
      if (data?.approaching && !wasApproaching.current) {
        wasApproaching.current = true;
        refreshNotifications();
      }
      if (!data?.approaching) wasApproaching.current = false;
    } catch (e) {
      console.warn("Failed to load queue status", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadQueue();
      // Live auto-refresh every 15s while this screen is focused.
      const interval = setInterval(() => loadQueue(true), 15000);
      return () => clearInterval(interval);
    }, [])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    loadQueue(true);
  };

  if (loading) {
    return (
      <ScreenContainer hasBottomNav scrollable={false}>
        <Header title={t.queue.title} showNotification />
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.brandPrimary} />
        </View>
        <BottomTabBar />
      </ScreenContainer>
    );
  }

  return (
    <View style={styles.root}>
      <ScreenContainer
        hasBottomNav
        refreshing={refreshing}
        onRefresh={handleRefresh}
      >
        <Header title={t.queue.title} showNotification />

        {queue?.has_active_booking && queue.booking ? (
          <View style={styles.content}>
            {/* Turn Reminder banner */}
            {queue.approaching && (
              <View style={styles.approachingBanner} testID="queue-approaching-banner">
                <View style={styles.approachingIcon}>
                  <MaterialCommunityIcons name="run-fast" size={22} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.approachingTitle}>{t.queue.approachingTitle}</Text>
                  <Text style={styles.approachingText}>
                    {t.queue.approachingLeaveBy} {formatClock(queue.recommended_leave)} · {t.queue.approachingTurnAround} {formatClock(queue.estimated_turn_time)}
                  </Text>
                </View>
              </View>
            )}

            {/* Live auto-update indicator */}
            <View style={styles.liveRow}>
              <View style={styles.liveDotPulse} />
              <Text style={styles.liveRowText}>{t.queue.liveUpdating}</Text>
            </View>

            {/* Hero Live Token Cards Comparison */}
            <View style={styles.tokenGrid}>
              <View style={styles.tokenBoxServing}>
                <Text style={styles.servingLabel}>{t.queue.currentTokenServing}</Text>
                <Text style={styles.servingToken}>{queue.current_token || "—"}</Text>
                <View style={styles.liveTag}>
                  <View style={styles.liveDot} />
                  <Text style={styles.liveTagText}>LIVE</Text>
                </View>
              </View>

              <View style={styles.tokenBoxYour}>
                <Text style={styles.yourLabel}>{t.queue.yourAssignedToken}</Text>
                <Text style={styles.yourToken}>{queue.your_token || queue.booking.token_number}</Text>
                <Text style={styles.positionTag}>
                  Position: #{queue.queue_position || 1}
                </Text>
              </View>
            </View>

            {/* Metric Cards Grid */}
            <View style={styles.metricGrid}>
              <View style={styles.metricCard}>
                <MaterialCommunityIcons name="account-group" size={24} color={colors.warning} />
                <Text style={styles.metricVal}>{queue.farmers_ahead ?? 0}</Text>
                <Text style={styles.metricLabel}>{t.queue.farmersAhead}</Text>
              </View>

              <View style={styles.metricCard}>
                <MaterialCommunityIcons name="timer-sand" size={24} color={colors.brandPrimary} />
                <Text style={styles.metricVal}>{queue.estimated_waiting_minutes ?? 0}m</Text>
                <Text style={styles.metricLabel}>{t.queue.estimatedWaitTime}</Text>
              </View>

              <View style={styles.metricCard}>
                <MaterialCommunityIcons name="clock-check-outline" size={24} color={colors.info} />
                <Text style={styles.metricVal}>{queue.estimated_processing_minutes || 15}m</Text>
                <Text style={styles.metricLabel}>Per Farmer Avg</Text>
              </View>

              <View style={styles.metricCard}>
                <MaterialCommunityIcons name="clock-outline" size={24} color="#7B1FA2" />
                <Text style={styles.metricVal} numberOfLines={1}>
                  {queue.booking.start_time.slice(0, 5)}
                </Text>
                <Text style={styles.metricLabel}>Slot Window</Text>
              </View>
            </View>

            {/* Booking Details Summary */}
            <View style={styles.detailsCard}>
              <Text style={styles.detailsTitle}>{t.queue.queueDetails}</Text>
              
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>{t.home.centre}</Text>
                <Text style={styles.infoVal}>{queue.centre_name}</Text>
              </View>

              {queue.centre_address ? (
                <View style={styles.infoRow}>
                  <Text style={styles.infoKey}>Location</Text>
                  <Text style={styles.infoVal}>{queue.centre_address}</Text>
                </View>
              ) : null}

              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>{t.home.crop}</Text>
                <Text style={styles.infoVal}>
                  {queue.commodity_name} ({queue.quantity} {queue.quantity_unit})
                </Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>{t.home.date}</Text>
                <Text style={styles.infoVal}>{queue.booking_date}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Time Slot</Text>
                <Text style={styles.infoVal}>{queue.time_slot}</Text>
              </View>
            </View>

            {/* Refresh Button */}
            <Button
              title={t.queue.refreshQueue}
              onPress={handleRefresh}
              loading={refreshing}
              icon="refresh"
              size="lg"
              style={styles.refreshBtn}
            />
          </View>
        ) : (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <MaterialCommunityIcons
                name="account-clock-outline"
                size={48}
                color={colors.onSurfaceTertiary}
              />
            </View>
            <Text style={styles.emptyTitle}>{t.queue.noActiveQueue}</Text>
            <Text style={styles.emptyDesc}>
              Reserve a procurement slot to get your real-time token and queue position.
            </Text>
            <Button
              title={t.home.bookProcurement}
              onPress={() => router.push("/booking/centre" as any)}
              icon="calendar-plus"
              size="lg"
              style={{ width: "100%", marginTop: spacing.lg }}
            />
          </View>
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
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    paddingBottom: 20,
  },
  approachingBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.brandPrimary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  approachingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  approachingTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  approachingText: {
    fontSize: 12,
    fontWeight: "600",
    color: "rgba(255,255,255,0.9)",
    marginTop: 2,
  },
  liveRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: spacing.sm,
  },
  liveDotPulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  liveRowText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.onSurfaceTertiary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  tokenGrid: {
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  tokenBoxServing: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.md + 4,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
  },
  servingLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.onSurfaceTertiary,
    textTransform: "uppercase",
    textAlign: "center",
  },
  servingToken: {
    fontSize: 26,
    fontWeight: "800",
    color: colors.onSurface,
    marginVertical: 4,
  },
  liveTag: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFEBEE",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: borderRadius.pill,
    gap: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.error,
  },
  liveTagText: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.error,
  },
  tokenBoxYour: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.md + 4,
    borderWidth: 2,
    borderColor: colors.brandPrimary,
    alignItems: "center",
    shadowColor: colors.brandPrimary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  yourLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.brandPrimary,
    textTransform: "uppercase",
    textAlign: "center",
  },
  yourToken: {
    fontSize: 26,
    fontWeight: "800",
    color: colors.brandPrimary,
    marginVertical: 4,
  },
  positionTag: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.onSurfaceSecondary,
  },
  metricGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  metricCard: {
    width: "47%",
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: "center",
  },
  metricVal: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.onSurface,
    marginTop: 4,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.onSurfaceTertiary,
    marginTop: 2,
    textAlign: "center",
  },
  detailsCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    marginBottom: spacing.lg,
  },
  detailsTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.onSurfaceSecondary,
    textTransform: "uppercase",
    marginBottom: spacing.sm,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  infoKey: {
    fontSize: 13,
    color: colors.onSurfaceTertiary,
    flex: 1,
  },
  infoVal: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.onSurface,
    flex: 2,
    textAlign: "right",
  },
  refreshBtn: {
    marginTop: spacing.xs,
  },
  emptyContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: colors.border,
    marginTop: spacing.lg,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.onSurface,
    textAlign: "center",
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 13,
    color: colors.onSurfaceTertiary,
    textAlign: "center",
    lineHeight: 18,
  },
});