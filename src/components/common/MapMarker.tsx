import React from "react";
import { StyleSheet, View } from "react-native";
import { Icon, type IconName } from "./Icon";
import { useTheme } from "../../theme/ThemeContext";

/** Map marker: a disc with one square corner that points at the place. */
export function MapMarker({ icon, size = 44, sos }: { icon: IconName; size?: number; sos?: boolean }) {
  const { colors, isDark } = useTheme();
  const bg = sos ? colors.sos : isDark ? colors.line : colors.fill;
  return (
    <View style={[styles.pin, { width: size, height: size, borderRadius: size / 2, borderBottomLeftRadius: 3, backgroundColor: bg }]}>
      <Icon name={icon} size={Math.round(size * 0.58)} color={sos || !isDark ? colors.onFill : colors.onLine} />
    </View>
  );
}

const styles = StyleSheet.create({ pin: { alignItems: "center", justifyContent: "center" } });
