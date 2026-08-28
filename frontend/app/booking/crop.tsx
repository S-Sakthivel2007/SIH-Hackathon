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
import { Commodity } from "@/src/types";

export default function BookingCropScreen() {
  const router = useRouter();
  const { t } = useLanguage();

  const [crops, setCrops] = useState<Commodity[]>([]);
  const [selectedCropId, setSelectedCropId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const getCropIcon = (name: string): keyof typeof MaterialCommunityIcons.glyphMap => {
    const lower = name.toLowerCase();
    if (lower.includes("paddy") || lower.includes("rice")) return "grain";
    if (lower.includes("wheat")) return "barley";
    if (lower.includes("maize") || lower.includes("corn")) return "corn";
    if (lower.includes("groundnut") || lower.includes("nut")) return "peanut";
    if (lower.includes("sugar")) return "fruit-cherries";
    return "sprout";
  };

  useEffect(() => {
    const loadCrops = async () => {
      try {
        const data = await BookingService.getCommodities();
        setCrops(data);
        if (data.length > 0) {
          setSelectedCropId(data[0].id);
        }
      } catch (e) {
        console.warn("Failed to load crops", e);
      } finally {
        setLoading(false);
      }
    };
    loadCrops();
  }, []);

  const handleNext = async () => {
    const chosen = crops.find((c) => c.id === selectedCropId);
    if (!chosen) return;

    await BookingDraftService.updateDraft({
      commodity_id: chosen.id,
      commodity_name: chosen.name,
    });
    router.push("/booking/quantity" as any);
  };

  return (
    <ScreenContainer scrollable={false}>
      <Header title="Step 4: Select Crop" subtitle={t.booking.selectCropTitle} showBack />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.brandPrimary} />
        </View>
      ) : (
        <FlatList
          data={crops}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const isSelected = item.id === selectedCropId;
            return (
              <TouchableOpacity
                style={[styles.cropCard, isSelected && styles.cropCardSelected]}
                onPress={() => setSelectedCropId(item.id)}
                activeOpacity={0.8}
              >
                <View style={[styles.cropIconBox, isSelected && styles.cropIconBoxSelected]}>
                  <MaterialCommunityIcons
                    name={getCropIcon(item.name)}
                    size={32}
                    color={isSelected ? colors.brandPrimary : colors.onSurfaceSecondary}
                  />
                </View>
                <Text style={[styles.cropName, isSelected && styles.cropNameSelected]}>
                  {item.name}
                </Text>
                {isSelected && (
                  <MaterialCommunityIcons
                    name="check-circle"
                    size={18}
                    color={colors.brandPrimary}
                    style={styles.checkIcon}
                  />
                )}
              </TouchableOpacity>
            );
          }}
        />
      )}

      <View style={styles.footer}>
        <Button
          title={`${t.common.next}: Select Quantity`}
          onPress={handleNext}
          disabled={!selectedCropId}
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
  columnWrapper: {
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  cropCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.border,
    minHeight: 120,
    position: "relative",
  },
  cropCardSelected: {
    borderColor: colors.brandPrimary,
    backgroundColor: "#F4FAF0",
  },
  cropIconBox: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  cropIconBoxSelected: {
    backgroundColor: colors.brandTertiary,
  },
  cropName: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.onSurface,
    textAlign: "center",
  },
  cropNameSelected: {
    color: colors.brandPrimary,
  },
  checkIcon: {
    position: "absolute",
    top: 10,
    right: 10,
  },
  footer: {
    paddingVertical: spacing.md,
  },
});