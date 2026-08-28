import React from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors, spacing, borderRadius } from "../constants/theme";
import { useLanguage } from "../contexts/LanguageContext";
import { useFarmer } from "../contexts/FarmerContext";
import { LanguageCode } from "../types";

interface LanguageModalProps {
  visible: boolean;
  onClose: () => void;
}

export const LanguageModal = ({ visible, onClose }: LanguageModalProps) => {
  const { language, setLanguage } = useLanguage();
  const { updateProfile, farmer } = useFarmer();

  const languages: { code: LanguageCode; name: string; native: string }[] = [
    { code: "en", name: "English", native: "English" },
    { code: "ta", name: "Tamil", native: "தமிழ்" },
    { code: "hi", name: "Hindi", native: "हिन्दी" },
  ];

  const handleSelect = async (code: LanguageCode) => {
    await setLanguage(code);
    if (farmer) {
      updateProfile({ preferred_language: code }).catch(() => {});
    }
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <MaterialCommunityIcons name="translate" size={24} color={colors.brandPrimary} />
                <Text style={styles.modalTitle}>Choose Language / மொழி / भाषा</Text>
              </View>

              <View style={styles.langList}>
                {languages.map((l) => {
                  const isSelected = language === l.code;
                  return (
                    <TouchableOpacity
                      key={l.code}
                      style={[styles.langOption, isSelected && styles.langOptionSelected]}
                      onPress={() => handleSelect(l.code)}
                      activeOpacity={0.7}
                    >
                      <View>
                        <Text
                          style={[
                            styles.nativeText,
                            isSelected && styles.selectedNativeText,
                          ]}
                        >
                          {l.native}
                        </Text>
                        <Text style={styles.langName}>{l.name}</Text>
                      </View>
                      {isSelected && (
                        <MaterialCommunityIcons
                          name="check-circle"
                          size={22}
                          color={colors.brandPrimary}
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
                <Text style={styles.closeBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    width: "100%",
    maxWidth: 360,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.onSurface,
    flex: 1,
  },
  langList: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  langOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  langOptionSelected: {
    borderColor: colors.brandPrimary,
    backgroundColor: colors.brandTertiary,
  },
  nativeText: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.onSurface,
  },
  selectedNativeText: {
    color: colors.onBrandTertiary,
  },
  langName: {
    fontSize: 12,
    color: colors.onSurfaceTertiary,
    marginTop: 2,
  },
  closeBtn: {
    backgroundColor: colors.brandPrimary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: "center",
  },
  closeBtnText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 15,
  },
});