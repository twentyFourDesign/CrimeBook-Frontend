import { Slot } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { LogBox } from "react-native";
import { useAppFonts } from "../src/theme/fonts";
import { KeyboardArea } from "../src/components/common/KeyboardArea";
import { FontsReady } from "../src/components/common/Text";
import { AuthProvider } from "../src/auth/AuthContext";
import { AppDataCacheProvider } from "../src/cache/AppDataCacheContext";
import { ReportDraftProvider } from "../src/report/ReportDraftContext";
import { VerificationDraftProvider } from "../src/verification/VerificationDraftContext";
import { ThemeProvider } from "../src/theme/ThemeContext";
import { usePushNotifications } from "../src/notifications/push";

// Suppress known Expo Go + Google Maps native warnings that appear during development.
// These are harmless in Expo Go — Google Maps requires a custom dev build. 
// Remove this block once the production build is being used.
LogBox.ignoreLogs([
  "Invalid view returned from registry, expecting AIRGoogleMap",
  "AIRGoogleMap",
  "RNMapsAirModule",
  "TurboModuleRegistry.getEnforcing",
  "Invariant Violation: TurboModuleRegistry",
  "Module RNMaps",
]);

function PushBootstrapper() {
  usePushNotifications();
  return null;
}

export default function RootLayout() {
  const fontsReady = useAppFonts();

  return (
    <SafeAreaProvider>
      <FontsReady.Provider value={fontsReady}>
      <ThemeProvider>
        <AuthProvider>
          <PushBootstrapper />
          <AppDataCacheProvider>
            <VerificationDraftProvider>
              <ReportDraftProvider>
                <KeyboardArea>
                  <Slot />
                </KeyboardArea>
              </ReportDraftProvider>
            </VerificationDraftProvider>
          </AppDataCacheProvider>
        </AuthProvider>
      </ThemeProvider>
      </FontsReady.Provider>
    </SafeAreaProvider>
  );
}
