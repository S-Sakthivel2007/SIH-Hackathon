import React, { useEffect } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuth } from "@/src/contexts/AuthContext";
import { colors, spacing } from "@/src/constants/theme";

/**
 * Graceful catch-all for any route that fails to match.
 * Instead of showing the raw "Unmatched Route / Page could not be found"
 * screen, we redirect the farmer to a safe destination based on session.
 */
export default function NotFoundScreen() {
  const router = useRouter();
  const { session, user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(() => {
      if (session && user) {
        router.replace("/home" as any);
      } else {
        router.replace("/auth/login" as any);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [loading, session, user]);

  return (
    <View style={styles.container} testID="not-found-redirect">
      <MaterialCommunityIcons name="compass-outline" size={56} color={colors.brandPrimary} />
      <Text style={styles.title}>Taking you back…</Text>
      <ActivityIndicator size="small" color={colors.brandPrimary} style={{ marginTop: spacing.md }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.onSurface,
    marginTop: spacing.md,
  },
});
