import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { colors, borderRadius, spacing } from "../constants/theme";
import { BookingStatus } from "../types";

interface BadgeProps {
  status: BookingStatus | string;
}

export const Badge = ({ status }: BadgeProps) => {
  const getBadgeStyle = () => {
    switch (status) {
      case "BOOKED":
      case "QUEUE_ASSIGNED":
        return {
          bg: colors.brandTertiary,
          text: colors.onBrandTertiary,
          label: "CONFIRMED",
        };
      case "APPROACHING":
      case "WAITING":
        return {
          bg: "#FFF3E0",
          text: colors.warning,
          label: "IN QUEUE",
        };
      case "PROCESSING":
        return {
          bg: "#E1F5FE",
          text: colors.info,
          label: "PROCESSING",
        };
      case "COMPLETED":
        return {
          bg: "#E8F5E9",
          text: colors.success,
          label: "COMPLETED",
        };
      case "CANCELLED":
        return {
          bg: "#FFEBEE",
          text: colors.error,
          label: "CANCELLED",
        };
      default:
        return {
          bg: colors.surfaceSecondary,
          text: colors.onSurfaceSecondary,
          label: status,
        };
    }
  };

  const config = getBadgeStyle();

  return (
    <View style={[styles.badge, { backgroundColor: config.bg }]}>
      <Text style={[styles.text, { color: config.text }]}>{config.label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
    alignSelf: "flex-start",
  },
  text: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
});