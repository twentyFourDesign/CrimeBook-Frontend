import { Pressable, StyleSheet, View } from "react-native";
import { Icon, type IconName } from "./Icon";
import { Text } from "./Text";
import { useTheme } from "../../theme/ThemeContext";

type Props = { icon: IconName; title: string; detail?: string; count?: number; onPress: () => void };

/** A full-width row that leads to another screen. */
export function LinkRow({ icon, title, detail, count, onPress }: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, { borderTopColor: colors.border }, pressed && { opacity: 0.6 }]}
    >
      <Icon name={icon} size={28} color={colors.accent} />
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{title}</Text>
        {detail ? <Text style={[styles.detail, { color: colors.textSecondary }]}>{detail}</Text> : null}
      </View>
      {count ? <Text style={[styles.count, { color: colors.text }]}>{count}</Text> : null}
      <Icon name="arrow-forward" size={22} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 76, paddingVertical: 12, borderTopWidth: 1 },
  title: { fontSize: 18, lineHeight: 24, fontWeight: "700" },
  detail: { fontSize: 15, lineHeight: 21 },
  count: { fontSize: 18, fontWeight: "600" },
});
