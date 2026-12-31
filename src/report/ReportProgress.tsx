import { Fragment } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../theme/ThemeContext";

type Props = { currentStep: number; totalSteps?: number };

/** Steps as stops along the line, the same line that later tracks the report. */
export function ReportProgress({ currentStep, totalSteps = 6 }: Props) {
  const { colors } = useTheme();
  return (
    <View
      style={styles.row}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 1, max: totalSteps, now: currentStep }}
    >
      {Array.from({ length: totalSteps }, (_, i) => {
        const done = i < currentStep;
        return (
          <Fragment key={i}>
            {i > 0 ? <View style={[styles.rail, { backgroundColor: done ? colors.line : colors.border }]} /> : null}
            <View
              style={[
                styles.stop,
                { borderColor: done ? colors.line : colors.borderStrong, backgroundColor: done ? colors.line : colors.bg },
              ]}
            />
          </Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", marginBottom: 24 },
  rail: { flex: 1, height: 4 },
  stop: { width: 16, height: 16, borderRadius: 8, borderWidth: 3 },
});
