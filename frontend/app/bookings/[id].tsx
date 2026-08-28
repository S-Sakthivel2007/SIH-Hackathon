import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/src/components/ScreenContainer";
import { Header } from "@/src/components/Header";
import { Badge } from "@/src/components/Badge";
import { Button } from "@/src/components/Button";
import { BookingService } from "@/src/services/BookingService";
import { QueueService } from "@/src/services/QueueService";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { useNotifications } from "@/src/contexts/NotificationContext";
import { colors, spacing, borderRadius } from "@/src/constants/theme";
import { Booking, QueueStatusResponse } from "@/src/types";

export default function BookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { t } = useLanguage();
  const { refreshNotifications } = useNotifications();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [queueInfo, setQueueInfo] = useState<QueueStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const loadData = async () => {
    if (!id) return;
    try {
      const [bData, qData] = await Promise.all([
        BookingService.getBooking(id),
        QueueService.getQueueStatus(id).catch(() => null),
      ]);
      setBooking(bData);
      setQueueInfo(qData);
    } catch (e) {
      console.warn("Error fetching booking details", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleCancelBooking = () => {
    Alert.alert(
      t.booking.cancelBooking,
      t.booking.cancelConfirm,
      [
        { text: t.common.cancel, style: "cancel" },
        {
          text: t.common.confirm,
          style: "destructive",
          onPress: async () => {
            if (!booking) return;
            setCancelling(true);
            try {
              const updated = await BookingService.cancelBooking(booking.id);
              setBooking(updated);
              await refreshNotifications();
              Alert.alert(t.common.success, t.booking.bookingCancelled);
            } catch (err: any) {
              Alert.alert(t.common.error, err.message || "Failed to cancel booking.");
            } finally {
              setCancelling(false);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <ScreenContainer scrollable={false}>
        <Header title={t.myBookings.bookingDetails} showBack />
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.brandPrimary} />
        </View>
      </ScreenContainer>
    );
  }

  if (!booking) {
    return (
      <ScreenContainer scrollable={false}>
        <Header title={t.myBookings.bookingDetails} showBack />
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>Booking not found.</Text>
        </View>
      </ScreenContainer>
    );
  }

  const isCancelled = booking.status === "CANCELLED";
  const isCompleted = booking.status === "COMPLETED";

  return (
    <ScreenContainer>
      <Header title={t.myBookings.bookingDetails} showBack />

      {/* Hero Token Card */}
      <View style={styles.tokenCard}>
        <Text style={styles.tokenLabel}>{t.booking.assignedToken}</Text>
        <Text style={styles.tokenNumber}>{booking.token_number}</Text>
        <Text style={styles.refCode}>Ref: {booking.booking_reference}</Text>
        <View style={styles.badgeWrapper}>
          <Badge status={booking.status} />
        </View>
      </View>

      {/* Queue breakdown if active */}
      {!isCancelled && !isCompleted && (
        <View style={styles.card}>
          <Text style={styles.cardSectionTitle}>{t.queue.title}</Text>
          <View style={styles.queueGrid}>
            <View style={styles.queueItem}>
              <Text style={styles.queueItemLabel}>{t.queue.currentTokenServing}</Text>
              <Text style={styles.queueItemVal}>{queueInfo?.current_token || "—"}</Text>
            </View>
            <View style={styles.queueItem}>
              <Text style={styles.queueItemLabel}>{t.queue.farmersAhead}</Text>
              <Text style={styles.queueItemVal}>
                {queueInfo?.farmers_ahead ?? 0}
              </Text>
            </View>
            <View style={styles.queueItem}>
              <Text style={styles.queueItemLabel}>{t.queue.estimatedWaitTime}</Text>
              <Text style={styles.queueItemVal}>
                {queueInfo?.estimated_waiting_minutes ?? booking.estimated_waiting_minutes} mins
              </Text>
            </View>
            <View style={styles.queueItem}>
              <Text style={styles.queueItemLabel}>{t.queue.estimatedProcessing}</Text>
              <Text style={styles.queueItemVal}>15 mins</Text>
            </View>
          </View>
        </View>
      )}

      {/* Booking Details Card */}
      <View style={styles.card}>
        <Text style={styles.cardSectionTitle}>Procurement Information</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoKey}>{t.home.centre}</Text>
          <Text style={styles.infoVal}>{booking.centre_name}</Text>
        </View>
        {booking.centre_address ? (
          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Address</Text>
            <Text style={styles.infoVal}>{booking.centre_address}</Text>
          </View>
        ) : null}
        <View style={styles.infoRow}>
          <Text style={styles.infoKey}>{t.home.crop}</Text>
          <Text style={styles.infoVal}>{booking.commodity_name}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoKey}>{t.home.quantity}</Text>
          <Text style={styles.infoVal}>
            {booking.quantity} {booking.quantity_unit}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoKey}>{t.home.date}</Text>
          <Text style={styles.infoVal}>{booking.booking_date}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoKey}>{t.home.time}</Text>
          <Text style={styles.infoVal}>
            {booking.start_time} - {booking.end_time}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoKey}>Farmer ID</Text>
          <Text style={styles.infoVal}>{booking.farmer_id || "—"}</Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionContainer}>
        {!isCancelled && !isCompleted && (
          <>
            <Button
              title={t.booking.viewQueue}
              onPress={() => router.push("/queue" as any)}
              icon="account-group-outline"
              size="lg"
              style={styles.actionBtn}
            />
            <Button
              title={t.booking.cancelBooking}
              onPress={handleCancelBooking}
              variant="danger"
              loading={cancelling}
              loadingText={t.booking.cancelling}
              size="lg"
              icon="close-circle-outline"
              style={styles.actionBtn}
            />
          </>
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    color: colors.error,
    fontSize: 16,
    fontWeight: "600",
  },
  tokenCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    alignItems: "center",
    marginBottom: spacing.md,
    borderWidth: 2,
    borderColor: colors.brandPrimary,
    shadowColor: colors.brandPrimary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  tokenLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.brandPrimary,
    letterSpacing: 1.5,
  },
  tokenNumber: {
    fontSize: 40,
    fontWeight: "800",
    color: colors.onSurface,
    marginVertical: 4,
  },
  refCode: {
    fontSize: 13,
    color: colors.onSurfaceTertiary,
    marginBottom: spacing.sm,
  },
  badgeWrapper: {
    marginTop: 4,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  cardSectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.onSurfaceSecondary,
    marginBottom: spacing.md,
    textTransform: "uppercase",
  },
  queueGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  queueItem: {
    width: "47%",
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
  queueItemLabel: {
    fontSize: 11,
    color: colors.onSurfaceTertiary,
  },
  queueItemVal: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.brandPrimary,
    marginTop: 4,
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
    fontSize: 14,
    fontWeight: "600",
    color: colors.onSurface,
    flex: 2,
    textAlign: "right",
  },
  actionContainer: {
    gap: spacing.md,
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
  actionBtn: {
    width: "100%",
  },
});