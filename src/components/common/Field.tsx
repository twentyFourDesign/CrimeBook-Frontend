import React from "react";
import { Pressable, View } from "react-native";
import { Text, TextInput } from "./Text";
import { themed } from "../../theme/themed";

type FieldProps = { label: string; hint?: string } & React.ComponentProps<typeof TextInput>;

/** A labelled text box: a quiet block with a line under it. */
export function Field({ label, hint, style, ...props }: FieldProps) {
  const styles = useStyles();
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        {...props}
        style={[styles.input, props.multiline && styles.multiline, props.editable === false && styles.locked, style]}
      />
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export function TextLink({ label, onPress, disabled, danger }: { label: string; onPress?: () => void; disabled?: boolean; danger?: boolean }) {
  const styles = useStyles();
  return (
    <Pressable onPress={onPress} disabled={disabled} style={styles.link} accessibilityRole="button">
      <Text style={[styles.linkText, danger && styles.danger]}>{label}</Text>
    </Pressable>
  );
}

const useStyles = themed((ui) => ({
  field: { marginBottom: 16 },
  label: { fontSize: 16, fontWeight: "600", color: ui.text, marginBottom: 6 },
  input: {
    backgroundColor: ui.surfaceFaint,
    borderBottomWidth: 2,
    borderBottomColor: ui.borderStrong,
    paddingHorizontal: 14,
    paddingVertical: 14,
    minHeight: 52,
    fontSize: 17,
    color: ui.text,
  },
  multiline: { minHeight: 96, textAlignVertical: "top" },
  locked: { borderBottomColor: ui.border, color: ui.textSecondary },
  hint: { fontSize: 15, lineHeight: 21, color: ui.textSecondary, marginTop: 6 },
  link: { minHeight: 48, justifyContent: "center", alignSelf: "flex-start" },
  linkText: { fontSize: 17, fontWeight: "700", color: ui.accent },
  danger: { color: ui.danger },
}));
