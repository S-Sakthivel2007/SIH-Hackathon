import React, { useEffect } from "react";
import { View, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { colors } from "@/src/constants/theme";
import { BookingDraftService } from "@/src/utils/bookingDraft";

export default function BookingCreateScreen() {
  const router = useRouter();

  useEffect(() => {
    BookingDraftService.clearDraft().then(() => {
      router.replace("/booking/centre" as any);
    });
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface, justifyContent: "center", alignItems: "center" }}>
      <ActivityIndicator size="large" color={colors.brandPrimary} />
    </View>
  );
}