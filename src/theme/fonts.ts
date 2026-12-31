import { useFonts } from "expo-font";

/** Gilda Display is the closest open-licence match to the lettering in the CrimeBook logo. */
export const HEADING_FONT = "GildaDisplay-Regular";

const FILES = {
  [HEADING_FONT]: require("../../assets/fonts/GildaDisplay-Regular.ttf"),
  "Commissioner-Regular": require("@expo-google-fonts/commissioner/400Regular/Commissioner_400Regular.ttf"),
  "Commissioner-Medium": require("@expo-google-fonts/commissioner/500Medium/Commissioner_500Medium.ttf"),
  "Commissioner-SemiBold": require("@expo-google-fonts/commissioner/600SemiBold/Commissioner_600SemiBold.ttf"),
  "Commissioner-Bold": require("@expo-google-fonts/commissioner/700Bold/Commissioner_700Bold.ttf"),
};

/** False until the fonts are ready. Screens show in the system font meanwhile, so SOS never waits on one. */
export function useAppFonts() {
  const [ready] = useFonts(FILES);
  return ready;
}

/** Custom fonts need one family per weight, because Android ignores fontWeight on them. */
export function bodyFont(weight: unknown): string {
  const w = weight === "bold" ? 700 : Number(weight) || 400;
  if (w >= 700) return "Commissioner-Bold";
  if (w >= 600) return "Commissioner-SemiBold";
  if (w >= 500) return "Commissioner-Medium";
  return "Commissioner-Regular";
}
