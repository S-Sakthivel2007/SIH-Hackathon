import React from "react";
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  View,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors, spacing, borderRadius } from "../constants/theme";

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "outline" | "danger" | "light";
  loading?: boolean;
  loadingText?: string;
  disabled?: boolean;
  icon?: keyof typeof MaterialCommunityIcons.glyphMap;
  iconPosition?: "left" | "right";
  style?: ViewStyle;
  textStyle?: TextStyle;
  size?: "sm" | "md" | "lg";
}

export const Button = ({
  title,
  onPress,
  variant = "primary",
  loading = false,
  loadingText,
  disabled = false,
  icon,
  iconPosition = "left",
  style,
  textStyle,
  size = "md",
}: ButtonProps) => {
  const isDisabled = disabled || loading;

  const getBgColor = () => {
    if (isDisabled) return colors.surfaceTertiary;
    switch (variant) {
      case "primary":
        return colors.brandPrimary;
      case "secondary":
        return colors.brandSecondary;
      case "danger":
        return colors.error;
      case "outline":
        return "transparent";
      case "light":
        return colors.brandTertiary;
      default:
        return colors.brandPrimary;
    }
  };

  const getTextColor = () => {
    if (isDisabled) return colors.onSurfaceTertiary;
    switch (variant) {
      case "outline":
        return colors.brandPrimary;
      case "light":
        return colors.onBrandTertiary;
      case "primary":
      case "secondary":
      case "danger":
      default:
        return "#FFFFFF";
    }
  };

  const getBorder = () => {
    if (variant === "outline") {
      return {
        borderWidth: 1.5,
        borderColor: isDisabled ? colors.border : colors.brandPrimary,
      };
    }
    return {};
  };

  const getHeight = () => {
    switch (size) {
      case "sm":
        return 40;
      case "lg":
        return 56;
      case "md":
      default:
        return 48;
    }
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
      style={[
        styles.button,
        {
          backgroundColor: getBgColor(),
          height: getHeight(),
          ...getBorder(),
        },
        style,
      ]}
    >
      {loading ? (
        <View style={styles.row}>
          <ActivityIndicator
            size="small"
            color={variant === "outline" ? colors.brandPrimary : "#FFFFFF"}
          />
          {loadingText ? (
            <Text style={[styles.text, { color: getTextColor() }, styles.loadingText, textStyle]}>
              {loadingText}
            </Text>
          ) : null}
        </View>
      ) : (
        <View style={styles.row}>
          {icon && iconPosition === "left" && (
            <MaterialCommunityIcons
              name={icon}
              size={size === "lg" ? 22 : 18}
              color={getTextColor()}
              style={styles.iconLeft}
            />
          )}
          <Text
            style={[
              styles.text,
              {
                color: getTextColor(),
                fontSize: size === "lg" ? 17 : size === "sm" ? 13 : 15,
              },
              textStyle,
            ]}
          >
            {title}
          </Text>
          {icon && iconPosition === "right" && (
            <MaterialCommunityIcons
              name={icon}
              size={size === "lg" ? 22 : 18}
              color={getTextColor()}
              style={styles.iconRight}
            />
          )}
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderRadius: borderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    minWidth: 48,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    fontWeight: "700",
    textAlign: "center",
    letterSpacing: 0.2,
  },
  loadingText: {
    marginLeft: spacing.sm,
  },
  iconLeft: {
    marginRight: spacing.sm,
  },
  iconRight: {
    marginLeft: spacing.sm,
  },
});