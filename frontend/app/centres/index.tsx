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
import { ProcurementCentreService } from "@/src/services/HelplineAndOtherServices";
import { BookingDraftService } from "@/src/utils/bookingDraft";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { colors, spacing, borderRadius } from "@/src/constants/theme";
import { ProcurementCentre } from "@/src/types";

export default function CentresScreen() {
  const router = useRouter();
  const { t } = useLanguage();

  const [centres, setCentres] = useState<ProcurementCentre[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ProcurementCentreService.getAll().then((data) => {
      setCentres(data);
      setLoading(false);
    });
  }, []);

  const handleBookAtCentre = async (centre: ProcurementCentre) => {
    await BookingDraftService.updateDraft({
      centre_id: centre.id,
      centre_name: centre.name,
      centre_address: centre.address,
      code_prefix: centre.code_prefix,
    });
    router.push("/booking/date" as any);
  };

  return (
    <ScreenContainer scrollable={false}>
      <Header title={t.centres.title} showBack />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.brandPrimary} />
        </View>
      ) : (
        <FlatList
          data={centres}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.iconBox}>
                  <MaterialCommunityIcons name="office-building" size={24} color={colors.brandPrimary} />
                </View>
                <View style={styles.headerInfo}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.district}>{item.district} District</Text>
                </View>
                <View style={styles.codePill}>
                  <Text style={styles.codePillText}>{item.code_prefix}</Text>
                </View>
              </View>

              <Text style={styles.address}>{item.address}</Text>

              <View style={styles.infoRow}>
                <MaterialCommunityIcons name="clock-outline" size={16} color={colors.onSurfaceTertiary} />
                <Text style={styles.hours}>09:00 AM - 05:00 PM (Monday - Saturday)</Text>
              </View>

              <View style={styles.infoRow}>
                <MaterialCommunityIcons name="check-decagram" size={16} color={colors.success} />
                <Text style={styles.status}>Status: {item.status} for direct procurement</Text>
              </View>

              <Button
                title={t.centres.bookAtCentre}
                onPress={() => handleBookAtCentre(item)}
                size="md"
                icon="calendar-plus"
                style={styles.bookBtn}
              />
            </View>
          )}
        />
      )}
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
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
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
    backgroundColor: colors.brandTertiary,
    justifyContent: "center",
    alignItems: "center",
    marginRight: spacing.sm,
  },
  headerInfo: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.onSurface,
  },
  district: {
    fontSize: 12,
    color: colors.onSurfaceTertiary,
    marginTop: 2,
  },
  codePill: {
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
  },
  codePillText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.brandPrimary,
  },
  address: {
    fontSize: 13,
    color: colors.onSurfaceSecondary,
    marginBottom: spacing.sm,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  hours: {
    fontSize: 12,
    color: colors.onSurfaceTertiary,
  },
  status: {
    fontSize: 12,
    color: colors.success,
    fontWeight: "600",
  },
  bookBtn: {
    marginTop: spacing.md,
  },
});