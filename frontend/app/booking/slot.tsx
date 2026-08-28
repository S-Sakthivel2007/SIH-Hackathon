import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/src/components/ScreenContainer";
import { Header } from "@/src/components/Header";
import { Button } from "@/src/components/Button";
import { BookingService } from "@/src/services/BookingService";
import { BookingDraftService } from "@/src/utils/bookingDraft";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { colors, spacing, borderRadius } from "@/src/constants/theme";
import { Slot } from "@/src/types";

export default function BookingSlotScreen() {
  const router = useRouter();
  const { t } = useLanguage();

  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSlots = async () => {
      try {
        const draft = await BookingDraftService.getDraft();
        if (!draft.centre_id) {
          router.replace("/booking/centre" as any);
          return;
        }
        const data = await BookingService.getSlots(draft.centre_id, draft.date);
        setSlots(data);
        const available = data.find((s) => s.status === "AVAILABLE" && s.booked_count < s.capacity);
        if (available) {
          setSelectedSlotId(available.id);
        }
      } catch (e) {
        console.warn("Failed to load slots", e);
      } finally {
        setLoading(false);
      }
    };
    loadSlots();
  }, []);

  const handleNext = async () => {
    const chosen = slots.find((s) => s.id === selectedSlotId);
    if (!chosen) return;

    await BookingDraftService.updateDraft({
      slot_id: chosen.id,
      start_time: chosen.start_time,
      end_time: chosen.end_time,
    });
    router.push("/booking/crop" as any);
  };

  return (
    <ScreenContainer scrollable={false}>
      <Header title="Step 3: Select Slot" subtitle={t.booking.selectSlotTitle} showBack />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.brandPrimary} />
        </View>
      ) : (
        <FlatList
          data={slots}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const isFull = item.status === "FULL" || item.booked_count >= item.capacity;
            const isSelected = item.id === selectedSlotId;
            const remaining = Math.max(0, item.capacity - item.booked_count);

            return (
              <TouchableOpacity
                style={[
                  styles.slotCard,
                  isSelected && styles.slotCardSelected,
                  isFull && styles.slotCardFull,
                ]}
                onPress={() => !isFull && setSelectedSlotId(item.id)}
                disabled={isFull}
                activeOpacity={0.8}
              >
                <View style={styles.slotLeft}>
                  <MaterialCommunityIcons
                    name="clock-time-four-outline"
                    size={22}
                    color={isSelected ? colors.brandPrimary : isFull ? colors.onSurfaceTertiary : colors.onSurface}
                  />
                  <Text style={[styles.timeText, isSelected && styles.timeTextSelected, isFull && styles.textMuted]}>
                    {item.start_time} - {item.end_time}
                  </Text>
                </View>

                <View style={styles.slotRight}>
                  {isFull ? (
                    <View style={styles.fullPill}>
                      <Text style={styles.fullPillText}>{t.booking.slotFull}</Text>
                    </View>
                  ) : (
                    <View style={[styles.availPill, isSelected && styles.availPillSelected]}>
                      <Text style={[styles.availPillText, isSelected && styles.availPillTextSelected]}>
                        {remaining} {t.booking.capacityRemaining}
                      </Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      <View style={styles.footer}>
        <Button
          title={`${t.common.next}: Select Crop`}
          onPress={handleNext}
          disabled={!selectedSlotId}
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
  list: {
    paddingBottom: 20,
  },
  slotCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.md + 4,
    marginBottom: spacing.sm,
    borderWidth: 2,
    borderColor: colors.border,
  },
  slotCardSelected: {
    borderColor: colors.brandPrimary,
    backgroundColor: "#F4FAF0",
  },
  slotCardFull: {
    backgroundColor: colors.surfaceSecondary,
    borderColor: "transparent",
    opacity: 0.6,
  },
  slotLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  timeText: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.onSurface,
  },
  timeTextSelected: {
    color: colors.brandPrimary,
  },
  textMuted: {
    color: colors.onSurfaceTertiary,
  },
  slotRight: {},
  availPill: {
    backgroundColor: colors.brandTertiary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
  },
  availPillSelected: {
    backgroundColor: colors.brandPrimary,
  },
  availPillText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.onBrandTertiary,
  },
  availPillTextSelected: {
    color: "#FFFFFF",
  },
  fullPill: {
    backgroundColor: "#FFCDD2",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
  },
  fullPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.error,
  },
  footer: {
    paddingVertical: spacing.md,
  },
});