import { StyleSheet, View } from "react-native";
import { Heading, Text } from "../common/Text";
import { ScreenBackButton } from "../common/ScreenBackButton";
import { useTheme } from "../../theme/ThemeContext";

type Props = { step: number; totalSteps?: number; title?: string };

export function ReportScreenHeader({ step, totalSteps = 6, title = "Report a crime" }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.header}>
      <ScreenBackButton />
      <Heading size={26} style={styles.title}>{title}</Heading>
      <Text style={{ fontSize: 16, color: colors.textSecondary }}>
        {step} of {totalSteps}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 14 },
  title: { flex: 1 },
});
