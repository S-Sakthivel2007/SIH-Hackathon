import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/src/components/ScreenContainer";
import { Header } from "@/src/components/Header";
import { Button } from "@/src/components/Button";
import { BookingDraftService, BookingDraft } from "@/src/utils/bookingDraft";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { colors, spacing, borderRadius } from "@/src/constants/theme";

export default function BookingTokenScreen() {
  const router = useRouter();
  const { t } = useLanguage();

  const [draft, setDraft] = useState<BookingDraft | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    BookingDraftService.getDraft().then((d) => {
      setDraft(d);
      setLoading(false);
    });
  }, []);

  const prefix = draft?.code_prefix || "CEN";

  return (
    <ScreenContainer scrollable={false}>
      <Header title="Step 6: Token Preview" subtitle="Real-time dynamic token assignment preview" showBack />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.brandPrimary} />
        </View>
      ) : (
        <View style={styles.content}>
          <View style={styles.tokenCard}>
            <View style={styles.badgeTop}>
              <MaterialCommunityIcons name="shield-check" size={18} color={colors.brandPrimary} />
              <Text style={styles.badgeTopText}>Dynamic PostgreSQL Atomic Token</Text>
            </View>

            <Text style={styles.tokenLabel}>{t.booking.assignedToken}</Text>
            <Text style={styles.tokenPrefix}>{prefix}-XXX</Text>
            <Text style={styles.tokenNote}>
              Your exact sequential token (e.g. {prefix}-001, {prefix}-002) will be locked and generated atomically via PostgreSQL transaction upon confirmation.
            </Text>
          </View>

          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <MaterialCommunityIcons name="office-building" size={20} color={colors.brandPrimary} />
              <Text style={styles.infoText}>{draft?.centre_name}</Text>
            </View>
            <View style={styles.infoRow}>
              <MaterialCommunityIcons name="calendar" size={20} color={colors.brandPrimary} />
              <Text style={styles.infoText}>{draft?.date} ({draft?.start_time} - {draft?.end_time})</Text>
            </View>
            <View style={styles.infoRow}>
              <MaterialCommunityIcons name="barley" size={20} color={colors.brandPrimary} />
              <Text style={styles.infoText}>{draft?.commodity_name} - {draft?.quantity} kg</Text>
            </View>
          </View>

          <View style={styles.waitNotice}>
            <MaterialCommunityIcons name="timer-sand" size={20} color={colors.warning} />
            <Text style={styles.waitNoticeText}>
              Estimated average processing: 15 minutes per farmer. Real live position will be tracked upon confirmation.
            </Text>
          </View>
        </View>
      )}

      <View style={styles.footer}>
        <Button
          title={`${t.common.next}: Review Booking`}
          onPress={() => router.push("/booking/review" as any)}
          size="lg"
          icon="arrow-right"
          iconPosition="right"
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flex: 1,
  },
  tokenCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    alignItems: "center",
    borderWidth: 2,
    borderColor: colors.brandPrimary,
    marginBottom: spacing.lg,
    shadowColor: colors.brandPrimary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  badgeTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.brandTertiary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
    marginBottom: spacing.md,
  },
  badgeTopText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.onBrandTertiary,
  },
  tokenLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.brandPrimary,
    letterSpacing: 1.5,
  },
  tokenPrefix: {
    fontSize: 36,
    fontWeight: "800",
    color: colors.onSurface,
    marginVertical: 4,
  },
  tokenNote: {
    fontSize: 12,
    color: colors.onSurfaceTertiary,
    textAlign: "center",
    marginTop: spacing.xs,
    lineHeight: 18,
  },
  infoCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  infoText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.onSurface,
    flex: 1,
  },
  waitNotice: {
    flexDirection: "row",
    backgroundColor: "#FFF8E1",
    borderRadius: borderRadius.md,
    padding: spacing.md,
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: "#FFE082",
  },
  waitNoticeText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.onSurface,
    flex: 1,
    lineHeight: 16,
  },
  footer: {
    paddingVertical: spacing.md,
    marginTop: "auto",
  },
});