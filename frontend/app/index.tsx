import React, { useEffect } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "@/src/contexts/AuthContext";
import { colors, spacing } from "@/src/constants/theme";

export default function Index() {
  const router = useRouter();
  const { user, session, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    const checkFlow = async () => {
      try {
        const hasChosenLang = await AsyncStorage.getItem("@farmer_connect_lang_selected");
        
        if (session && user) {
          router.replace("/home" as any);
        } else if (!hasChosenLang) {
          router.replace("/language" as any);
        } else {
          router.replace("/auth/login" as any);
        }
      } catch (e) {
        router.replace("/auth/login" as any);
      }
    };

    const timer = setTimeout(checkFlow, 300);
    return () => clearTimeout(timer);
  }, [loading, session, user]);

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <MaterialCommunityIcons name="sprout" size={64} color="#FFFFFF" />
        </View>
        <Text style={styles.title}>FARMER CONNECT</Text>
        <Text style={styles.subtitle}>Direct Crop Procurement & Live Queue</Text>
        <ActivityIndicator size="large" color={colors.brandPrimary} style={styles.loader} />
        <Text style={styles.loadingText}>Checking saved session...</Text>
      </View>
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
  content: {
    alignItems: "center",
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.brandPrimary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.lg,
    shadowColor: colors.brandPrimary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: colors.onSurface,
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.onSurfaceTertiary,
    textAlign: "center",
  },
  loader: {
    marginTop: spacing["2xl"],
  },
  loadingText: {
    fontSize: 13,
    color: colors.onSurfaceTertiary,
    marginTop: spacing.sm,
  },
});