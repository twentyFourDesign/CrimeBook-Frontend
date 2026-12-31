import { Slot } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { LogBox } from "react-native";
import { useFonts } from "expo-font";
import { FONTS } from "../src/theme/fonts";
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
  // Screens show straight away in the system font if a font is slow or fails, so SOS never waits on one.
  useFonts(FONTS);

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <PushBootstrapper />
          <AppDataCacheProvider>
            <VerificationDraftProvider>
              <ReportDraftProvider>
                <Slot />
              </ReportDraftProvider>
            </VerificationDraftProvider>
          </AppDataCacheProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
