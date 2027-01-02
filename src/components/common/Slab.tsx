import React from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { CrimeBookLoader } from "./CrimeBookLoader";
import { Icon, type IconName } from "./Icon";
import { Text } from "./Text";
import { useTheme } from "../../theme/ThemeContext";

type Props = {
  label: string;
  icon?: IconName;
  /** navy: main action. sos: emergencies only. quiet: everything else. */
  tone?: "navy" | "sos" | "quiet";
  /** tall puts the icon above the label, for the blocks on the home and SOS screens */
  tall?: boolean;
  trailing?: IconName;
  busy?: boolean;
  disabled?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  labelSize?: number;
};

/** The square-cornered block of colour used for every main action. */
export function Slab({ label, icon, tone = "navy", tall, trailing, busy, disabled, onPress, style, labelSize }: Props) {
  const { colors } = useTheme();
  const bg = tone === "sos" ? colors.sos : tone === "navy" ? colors.fill : colors.surfaceFaint;
  const fg = tone === "quiet" ? colors.text : colors.onFill;
  const size = labelSize ?? (tall ? 23 : 18);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      style={({ pressed }) => [
        tall ? styles.tall : styles.bar,
        { backgroundColor: disabled ? colors.fillDisabled : bg, opacity: pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {busy ? (
        <View style={[styles.busy, !tall && styles.busyBar]}>
          <CrimeBookLoader size="small" barColor={fg} ballColor={colors.onFillSoft} />
        </View>
      ) : (
        <>
          {icon ? <Icon name={icon} size={tall ? Math.round(size * 1.4) : 26} color={fg} /> : null}
          <Text style={[!tall && styles.label, { color: fg, fontSize: size, lineHeight: Math.round(size * 1.25), fontWeight: "700" }]}>
            {label}
          </Text>
          {trailing ? <Icon name={trailing} size={24} color={fg} /> : null}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { minHeight: 60, paddingHorizontal: 20, paddingVertical: 12, flexDirection: "row", alignItems: "center", gap: 12 },
  label: { flex: 1 },
  tall: { padding: 18, justifyContent: "space-between", alignItems: "flex-start", minHeight: 120 },
  // The loader's own box is 100 tall; the bars sit just below its middle.
  busyBar: { height: 36, transform: [{ translateY: -7 }] },
  busy: { flex: 1, alignSelf: "center", alignItems: "center", justifyContent: "center" },
});
