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
import { ProcurementCentre } from "@/src/types";

export default function BookingCentreScreen() {
  const router = useRouter();
  const { t } = useLanguage();

  const [centres, setCentres] = useState<ProcurementCentre[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCentres = async () => {
      try {
        const data = await BookingService.getCentres();
        setCentres(data);
        const draft = await BookingDraftService.getDraft();
        if (draft.centre_id) {
          setSelectedId(draft.centre_id);
        } else if (data.length > 0) {
          setSelectedId(data[0].id);
        }
      } catch (e) {
        console.warn("Failed to load centres", e);
      } finally {
        setLoading(false);
      }
    };
    loadCentres();
  }, []);

  const handleNext = async () => {
    const chosen = centres.find((c) => c.id === selectedId);
    if (!chosen) return;

    await BookingDraftService.updateDraft({
      centre_id: chosen.id,
      centre_name: chosen.name,
      centre_address: chosen.address,
      code_prefix: chosen.code_prefix,
    });
    router.push("/booking/date" as any);
  };

  return (
    <ScreenContainer scrollable={false}>
      <Header title="Step 1: Select Centre" subtitle={t.booking.selectCentreTitle} showBack />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.brandPrimary} />
        </View>
      ) : (
        <FlatList
          data={centres}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const isSelected = item.id === selectedId;
            return (
              <TouchableOpacity
                style={[styles.centreCard, isSelected && styles.centreCardSelected]}
                onPress={() => setSelectedId(item.id)}
                activeOpacity={0.8}
              >
                <View style={styles.cardHeader}>
                  <View style={[styles.iconBox, isSelected && styles.iconBoxSelected]}>
                    <MaterialCommunityIcons
                      name="office-building-marker"
                      size={24}
                      color={isSelected ? colors.brandPrimary : colors.onSurfaceSecondary}
                    />
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={[styles.centreName, isSelected && styles.centreNameSelected]}>
                      {item.name}
                    </Text>
                    <Text style={styles.centreDistrict}>{item.district} District</Text>
                  </View>
                  <View style={[styles.radioCircle, isSelected && styles.radioCircleSelected]}>
                    {isSelected && <View style={styles.radioInner} />}
                  </View>
                </View>
                <Text style={styles.centreAddress}>{item.address}</Text>
                <View style={styles.badgeRow}>
                  <View style={styles.openPill}>
                    <Text style={styles.openPillText}>OPEN: 09:00 AM - 05:00 PM</Text>
                  </View>
                  <View style={styles.codePill}>
                    <Text style={styles.codePillText}>Code: {item.code_prefix}</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      <View style={styles.footer}>
        <Button
          title={`${t.common.next}: Select Date`}
          onPress={handleNext}
          disabled={!selectedId}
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
  centreCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    borderWidth: 2,
    borderColor: colors.border,
  },
  centreCardSelected: {
    borderColor: colors.brandPrimary,
    backgroundColor: "#F4FAF0",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceSecondary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: spacing.sm,
  },
  iconBoxSelected: {
    backgroundColor: colors.brandTertiary,
  },
  cardInfo: {
    flex: 1,
  },
  centreName: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.onSurface,
  },
  centreNameSelected: {
    color: colors.brandPrimary,
  },
  centreDistrict: {
    fontSize: 12,
    color: colors.onSurfaceTertiary,
    marginTop: 2,
  },
  radioCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
  },
  radioCircleSelected: {
    borderColor: colors.brandPrimary,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.brandPrimary,
  },
  centreAddress: {
    fontSize: 13,
    color: colors.onSurfaceSecondary,
    marginBottom: spacing.sm,
  },
  badgeRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  openPill: {
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
  },
  openPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.success,
  },
  codePill: {
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
  },
  codePillText: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.onSurfaceTertiary,
  },
  footer: {
    paddingVertical: spacing.md,
  },
});