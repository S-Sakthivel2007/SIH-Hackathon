import React, { ReactNode } from "react";
import { View, StyleSheet, ScrollView, ViewStyle, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "../constants/theme";

interface ScreenContainerProps {
  children: ReactNode;
  scrollable?: boolean;
  style?: ViewStyle;
  contentContainerStyle?: ViewStyle;
  hasBottomNav?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
}

export const ScreenContainer = ({
  children,
  scrollable = true,
  style,
  contentContainerStyle,
  hasBottomNav = false,
  refreshing,
  onRefresh,
}: ScreenContainerProps) => {
  const insets = useSafeAreaInsets();

  const containerStyle = [
    styles.container,
    {
      paddingTop: insets.top > 0 ? insets.top : spacing.md,
      paddingBottom: hasBottomNav ? 75 + insets.bottom : insets.bottom + spacing.lg,
    },
    style,
  ];

  if (scrollable) {
    return (
      <View style={styles.root}>
        <ScrollView
          style={styles.root}
          contentContainerStyle={[containerStyle, contentContainerStyle]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={Boolean(refreshing)}
                onRefresh={onRefresh}
                colors={[colors.brandPrimary]}
                tintColor={colors.brandPrimary}
              />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      </View>
    );
  }

  return <View style={[styles.root, containerStyle, contentContainerStyle]}>{children}</View>;
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  container: {
    paddingHorizontal: spacing.lg,
  },
});