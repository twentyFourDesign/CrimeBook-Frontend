import React from "react";
import { Text, type StyleProp, type TextStyle } from "react-native";
import { Icon } from "../common/Icon";

/** Shows a forensic flag such as "⚠️ NO-GPS-DATA" with a CrimeBook icon in place of the emoji. */
export function FlagLabel({ flag, style }: { flag: string; style?: StyleProp<TextStyle> }) {
  return (
    <Text style={style}>
      <Icon name={flag.startsWith("⚠") ? "warning" : "checkmark-circle"} size={10} /> {flag.replace(/^[^A-Za-z0-9]+/, "")}
    </Text>
  );
}
