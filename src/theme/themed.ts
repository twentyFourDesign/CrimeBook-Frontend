import { StyleSheet } from "react-native";
import { DARK, LIGHT, type ColorPalette } from "./colors";
import { useTheme } from "./ThemeContext";

/** StyleSheet.create that follows light and dark mode. Returns a hook: `const styles = useStyles();` */
export function themed<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>>(
  build: (ui: ColorPalette) => T & StyleSheet.NamedStyles<any>,
): () => T {
  const light = StyleSheet.create(build(LIGHT)) as T;
  const dark = StyleSheet.create(build(DARK)) as T;
  return () => (useTheme().isDark ? dark : light);
}
