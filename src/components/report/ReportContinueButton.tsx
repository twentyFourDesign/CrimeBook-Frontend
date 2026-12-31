import { Pressable, StyleSheet, Text, View } from "react-native";
import { Icon } from "../common/Icon";

type Props = {
  label?: string;
  onPress: () => void;
  disabled?: boolean;
};

export function ReportContinueButton({ label = "Continue", onPress, disabled }: Props) {
  return (
    <Pressable
      style={[styles.button, disabled && styles.buttonDisabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
    >
      <View style={styles.row}>
        <Text style={styles.buttonText}>{label}</Text>
        <Icon name="chevron-forward" size={18} color="#fff" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { backgroundColor: "#095497", paddingVertical: 16, borderRadius: 12, alignItems: "center" },
  buttonDisabled: { backgroundColor: "#9DBBD5" },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  row: { flexDirection: "row", alignItems: "center", gap: 4 },
});
