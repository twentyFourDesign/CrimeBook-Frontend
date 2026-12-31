import { Platform } from "react-native";
import { useFonts } from "expo-font";

/**
 * iPhones use San Francisco, their own system font. Apple does not allow it to be bundled with an app
 * (https://developer.apple.com/fonts/), so everything else uses Inter, an open-licence font close to it.
 */
const SYSTEM_FONT = Platform.OS === "ios";

const FILES: Record<string, number> =
  Platform.OS === "ios"
    ? {}
    : {
        "Inter-Regular": require("@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf"),
        "Inter-Medium": require("@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf"),
        "Inter-SemiBold": require("@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf"),
        "Inter-Bold": require("@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf"),
      };

/** False until the fonts are ready. Screens show in the system font meanwhile, so SOS never waits on one. */
export function useAppFonts() {
  const [ready] = useFonts(FILES);
  return ready && !SYSTEM_FONT;
}

/** Custom fonts need one family per weight, because Android ignores fontWeight on them. */
export function bodyFont(weight: unknown): string {
  const w = weight === "bold" ? 700 : Number(weight) || 400;
  if (w >= 700) return "Inter-Bold";
  if (w >= 600) return "Inter-SemiBold";
  if (w >= 500) return "Inter-Medium";
  return "Inter-Regular";
}
