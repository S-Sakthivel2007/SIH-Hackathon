import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/src/components/ScreenContainer";
import { Header } from "@/src/components/Header";
import { Button } from "@/src/components/Button";
import { BookingDraftService, BookingDraft } from "@/src/utils/bookingDraft";
import { BookingService } from "@/src/services/BookingService";
import { useFarmer } from "@/src/contexts/FarmerContext";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { colors, spacing, borderRadius } from "@/src/constants/theme";

export default function BookingReviewScreen() {
  const router = useRouter();
  const { farmer } = useFarmer();
  const { t } = useLanguage();

  const [draft, setDraft] = useState<BookingDraft | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    BookingDraftService.getDraft().then(setDraft);
  }, []);

  const handleConfirm = async () => {
    if (!draft || !draft.centre_id || !draft.slot_id || !draft.commodity_id || !draft.quantity) {
      Alert.alert(t.common.error, "Incomplete booking details. Please start again.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await BookingService.createBooking({
        centre_id: draft.centre_id,
        slot_id: draft.slot_id,
        commodity_id: draft.commodity_id,
        commodity_name: draft.commodity_name || "Crop",
        quantity: draft.quantity,
        quantity_unit: draft.quantity_unit || "kg",
      });

      if (res.success && res.booking) {
        await BookingDraftService.clearDraft();
        router.replace({
          pathname: "/booking/success" as any,
          params: {
            booking_id: res.booking.id,
            token_number: res.token_number,
            booking_reference: res.booking_reference,
            centre_name: res.centre_name,
            date: res.date,
            time: res.time,
          },
        });
      } else {
        setErrorMessage("Could not complete booking. Please try another slot.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || t.errors.databaseError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer scrollable={false}>
      <Header title="Step 7: Review & Confirm" subtitle={t.booking.reviewTitle} showBack />

      {errorMessage ? (
        <View style={styles.errorBanner}>
          <MaterialCommunityIcons name="alert-circle" size={20} color={colors.error} />
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : null}

      <View style={styles.reviewCard}>
        <View style={styles.row}>
          <Text style={styles.label}>Farmer Name</Text>
          <Text style={styles.value}>{farmer?.name || "Farmer"}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>{t.home.farmerId}</Text>
          <Text style={styles.value}>{farmer?.farmer_id || "FRM10001"}</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <Text style={styles.label}>{t.home.centre}</Text>
          <Text style={styles.value}>{draft?.centre_name}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>{t.home.date}</Text>
          <Text style={styles.value}>{draft?.date}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>{t.home.time}</Text>
          <Text style={styles.value}>
            {draft?.start_time} - {draft?.end_time}
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <Text style={styles.label}>{t.home.crop}</Text>
          <Text style={styles.value}>{draft?.commodity_name}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>{t.home.quantity}</Text>
          <Text style={[styles.value, styles.valueHighlight]}>
            {draft?.quantity} {draft?.quantity_unit || "kg"}
          </Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Button
          title={t.booking.confirmBooking}
          onPress={handleConfirm}
          loading={submitting}
          loadingText={t.booking.confirming}
          size="lg"
          icon="check-circle"
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFEBEE",
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  errorText: {
    color: colors.error,
    fontSize: 13,
    fontWeight: "600",
    flex: 1,
  },
  reviewCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  label: {
    fontSize: 13,
    color: colors.onSurfaceTertiary,
    flex: 1,
  },
  value: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.onSurface,
    flex: 2,
    textAlign: "right",
  },
  valueHighlight: {
    color: colors.brandPrimary,
    fontSize: 16,
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: spacing.sm,
  },
  footer: {
    paddingVertical: spacing.md,
    marginTop: "auto",
  },
});