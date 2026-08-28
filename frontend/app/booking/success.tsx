import React, { useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/src/components/ScreenContainer";
import { Button } from "@/src/components/Button";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { useNotifications } from "@/src/contexts/NotificationContext";
import { colors, spacing, borderRadius } from "@/src/constants/theme";

export default function BookingSuccessScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { refreshNotifications } = useNotifications();
  const params = useLocalSearchParams<{
    booking_id: string;
    token_number: string;
    booking_reference: string;
    centre_name: string;
    date: string;
    time: string;
  }>();

  useEffect(() => {
    // A confirmation notification was created server-side; refresh the badge now.
    refreshNotifications();
  }, []);


  return (
    <ScreenContainer scrollable={false}>
      <View style={styles.centerContainer}>
        <View style={styles.successIconCircle}>
          <MaterialCommunityIcons name="check" size={48} color="#FFFFFF" />
        </View>

        <Text style={styles.title}>{t.booking.bookingConfirmed}</Text>
        <Text style={styles.subtitle}>Your slot is verified and secured in the database.</Text>

        <View style={styles.tokenCard}>
          <Text style={styles.tokenLabel}>{t.booking.assignedToken}</Text>
          <Text style={styles.tokenNumber}>{params.token_number || "KOV-001"}</Text>
          <Text style={styles.refCode}>
            {t.booking.bookingRef}: {params.booking_reference}
          </Text>
          <View style={styles.divider} />
          <Text style={styles.centreText}>{params.centre_name}</Text>
          <Text style={styles.timeText}>{params.date} | {params.time}</Text>
        </View>

        <Text style={styles.note}>{t.booking.tokenSeqNote}</Text>

        <View style={styles.btnRow}>
          <Button
            title={t.booking.viewQueue}
            onPress={() => router.replace("/queue" as any)}
            size="lg"
            icon="account-group-outline"
            style={styles.actionBtn}
          />
          <Button
            title={t.booking.goToHome}
            onPress={() => router.replace("/home" as any)}
            variant="outline"
            size="lg"
            icon="home-outline"
            style={styles.actionBtn}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.sm,
  },
  successIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
    shadowColor: colors.brandPrimary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.onSurface,
    textAlign: "center",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: colors.onSurfaceTertiary,
    textAlign: "center",
    marginBottom: spacing.xl,
  },
  tokenCard: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    alignItems: "center",
    borderWidth: 2,
    borderColor: colors.brandPrimary,
    marginBottom: spacing.md,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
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
    fontSize: 44,
    fontWeight: "800",
    color: colors.onSurface,
    marginVertical: 4,
  },
  refCode: {
    fontSize: 12,
    color: colors.onSurfaceTertiary,
  },
  divider: {
    width: "100%",
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: spacing.md,
  },
  centreText: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.onSurface,
    textAlign: "center",
  },
  timeText: {
    fontSize: 13,
    color: colors.onSurfaceTertiary,
    marginTop: 2,
    textAlign: "center",
  },
  note: {
    fontSize: 12,
    color: colors.onSurfaceTertiary,
    textAlign: "center",
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.md,
    lineHeight: 18,
  },
  btnRow: {
    width: "100%",
    gap: spacing.sm,
  },
  actionBtn: {
    width: "100%",
  },
});