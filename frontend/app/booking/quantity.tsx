import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/src/components/ScreenContainer";
import { Header } from "@/src/components/Header";
import { Button } from "@/src/components/Button";
import { BookingDraftService } from "@/src/utils/bookingDraft";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { colors, spacing, borderRadius } from "@/src/constants/theme";

export default function BookingQuantityScreen() {
  const router = useRouter();
  const { t } = useLanguage();

  const presetOptions = [25, 50, 75, 100];
  const [selectedPreset, setSelectedPreset] = useState<number | null>(50);
  const [customValue, setCustomValue] = useState<string>("");
  const [isCustom, setIsCustom] = useState(false);

  const handleSelectPreset = (val: number) => {
    setSelectedPreset(val);
    setIsCustom(false);
    setCustomValue("");
  };

  const handleCustomChange = (text: string) => {
    const clean = text.replace(/[^0-9]/g, "");
    setCustomValue(clean);
    if (clean) {
      setIsCustom(true);
      setSelectedPreset(null);
    }
  };

  const effectiveQuantity = isCustom
    ? parseFloat(customValue) || 0
    : selectedPreset || 0;

  const handleNext = async () => {
    if (effectiveQuantity <= 0) return;

    await BookingDraftService.updateDraft({
      quantity: effectiveQuantity,
      quantity_unit: "kg",
    });
    router.push("/booking/token" as any);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      <ScreenContainer scrollable={false}>
        <Header title="Step 5: Select Quantity" subtitle={t.booking.selectQuantityTitle} showBack />

        {/* Presets Grid */}
        <View style={styles.presetGrid}>
          {presetOptions.map((val) => {
            const isSelected = !isCustom && selectedPreset === val;
            return (
              <TouchableOpacity
                key={val}
                style={[styles.presetCard, isSelected && styles.presetCardSelected]}
                onPress={() => handleSelectPreset(val)}
                activeOpacity={0.8}
              >
                <Text style={[styles.presetNumber, isSelected && styles.presetNumberSelected]}>
                  {val}
                </Text>
                <Text style={[styles.presetUnit, isSelected && styles.presetUnitSelected]}>
                  {t.common.kg}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Custom Input Card */}
        <View style={[styles.customCard, isCustom && styles.customCardSelected]}>
          <View style={styles.customHeader}>
            <MaterialCommunityIcons
              name="scale-bathroom"
              size={22}
              color={isCustom ? colors.brandPrimary : colors.onSurfaceTertiary}
            />
            <Text style={[styles.customLabel, isCustom && styles.customLabelSelected]}>
              {t.booking.customQuantity}
            </Text>
          </View>

          <View style={styles.inputRow}>
            <TextInput
              style={styles.customInput}
              placeholder={t.booking.enterQuantityKg}
              placeholderTextColor={colors.onSurfaceTertiary}
              keyboardType="numeric"
              value={customValue}
              onChangeText={handleCustomChange}
              onFocus={() => {
                setIsCustom(true);
                setSelectedPreset(null);
              }}
            />
            <Text style={styles.kgSuffix}>{t.common.kg}</Text>
          </View>
        </View>

        {/* Selected Summary Card */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Delivery Quantity:</Text>
          <Text style={styles.summaryValue}>
            {effectiveQuantity > 0 ? `${effectiveQuantity} kg` : "Please select quantity"}
          </Text>
        </View>

        <View style={styles.footer}>
          <Button
            title={`${t.common.next}: Token Preview`}
            onPress={handleNext}
            disabled={effectiveQuantity <= 0}
            size="lg"
            icon="arrow-right"
            iconPosition="right"
          />
        </View>
      </ScreenContainer>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  presetGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  presetCard: {
    width: "47%",
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.border,
  },
  presetCardSelected: {
    borderColor: colors.brandPrimary,
    backgroundColor: "#F4FAF0",
  },
  presetNumber: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.onSurface,
  },
  presetNumberSelected: {
    color: colors.brandPrimary,
  },
  presetUnit: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.onSurfaceTertiary,
    marginTop: 2,
  },
  presetUnitSelected: {
    color: colors.brandPrimary,
  },
  customCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 2,
    borderColor: colors.border,
    marginBottom: spacing.lg,
  },
  customCardSelected: {
    borderColor: colors.brandPrimary,
    backgroundColor: "#F4FAF0",
  },
  customHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  customLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.onSurface,
  },
  customLabelSelected: {
    color: colors.brandPrimary,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceSecondary,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    height: 48,
  },
  customInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: colors.onSurface,
  },
  kgSuffix: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.onSurfaceTertiary,
  },
  summaryCard: {
    backgroundColor: colors.brandTertiary,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.onBrandTertiary,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.onBrandTertiary,
    marginTop: 2,
  },
  footer: {
    paddingVertical: spacing.md,
    marginTop: "auto",
  },
});