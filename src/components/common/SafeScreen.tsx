import type { ReactNode } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../../theme/ThemeContext";

type Props = {
  children: ReactNode;
  /** Set when the screen ends in a ReportFooter, which clears the navigation bar itself. */
  hasFooter?: boolean;
};

/** Keeps a full-screen page, scrolled or not, out from under the phone's own bars. */
export function SafeScreen({ children, hasFooter }: Props) {
  const { colors } = useTheme();
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.bg }}
      edges={hasFooter ? ["top", "left", "right"] : ["top", "bottom", "left", "right"]}
    >
      {children}
    </SafeAreaView>
  );
}
