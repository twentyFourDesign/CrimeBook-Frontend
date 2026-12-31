import React from "react";
import { View, type StyleProp, type TextStyle } from "react-native";
import { Text } from "../common/Text";
import { Icon } from "../common/Icon";
import { useTheme } from "../../theme/ThemeContext";
import { sentenceCase } from "../../constants/labels";

/** Shows a scoring flag such as "⚠️ NO-GPS-DATA" as a CrimeBook icon and plain words. */
export function FlagLabel({ flag, style }: { flag: string; style?: StyleProp<TextStyle> }) {
  const { colors } = useTheme();
  const warn = flag.startsWith("⚠");
  const words = sentenceCase(flag.replace(/^[^A-Za-z0-9]+/, "").replace(/-/g, " ")).replace(/\bgps\b/gi, "GPS");
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <Icon name={warn ? "warning" : "checkmark-circle"} size={18} color={warn ? colors.warning : colors.success} />
      <Text style={style}>{words}</Text>
    </View>
  );
}
