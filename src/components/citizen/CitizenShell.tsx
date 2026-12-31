import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CitizenTabBar } from "./CitizenTabBar";
import { useTheme } from "../../theme/ThemeContext";

type Props = {
  children: ReactNode;
  /** Lets a map or a block of colour run up behind the status bar. */
  bleed?: boolean;
};

export function CitizenShell({ children, bleed }: Props) {
  const { colors } = useTheme();
  return (
    <SafeAreaView
      style={[styles.fill, { backgroundColor: colors.bg }]}
      edges={bleed ? ["left", "right"] : ["top", "left", "right"]}
    >
      <View style={styles.fill}>{children}</View>
      <CitizenTabBar />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
