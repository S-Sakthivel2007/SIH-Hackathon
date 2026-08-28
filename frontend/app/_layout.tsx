import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { LogBox } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { useIconFonts } from "@/src/hooks/use-icon-fonts";
import { LanguageProvider } from "@/src/contexts/LanguageContext";
import { AuthProvider } from "@/src/contexts/AuthContext";
import { FarmerProvider } from "@/src/contexts/FarmerContext";
import { NotificationProvider } from "@/src/contexts/NotificationContext";

LogBox.ignoreAllLogs(true);

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useIconFonts();

  useEffect(() => {
    if (loaded || error) {
      SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <AuthProvider>
          <FarmerProvider>
            <NotificationProvider>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: "#FDFBF7" },
                  animation: "slide_from_right",
                }}
              />
            </NotificationProvider>
          </FarmerProvider>
        </AuthProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
