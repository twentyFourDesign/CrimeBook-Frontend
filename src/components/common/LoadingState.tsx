import React from "react";
import { View, ViewStyle } from "react-native";
import { Text } from "./Text";
import { CrimeBookLoader } from "./CrimeBookLoader";
import { themed } from "../../theme/themed";

type Props = {
  message?: string;
  size?: "small" | "medium" | "large";
  fullScreen?: boolean;
  inline?: boolean;
  style?: ViewStyle;
  barColor?: string;
  ballColor?: string;
};

export function LoadingState({
  message,
  size = "large",
  fullScreen = false,
  inline = false,
  style,
  barColor,
  ballColor,
}: Props) {
  const styles = useStyles();
  const content = (
    <View style={[styles.inner, inline && styles.inline, style]}>
      <CrimeBookLoader size={size} barColor={barColor} ballColor={ballColor} />
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );

  if (fullScreen) {
    return <View style={styles.fullScreen}>{content}</View>;
  }

  return content;
}

const useStyles = themed((ui) => ({
  fullScreen: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: ui.bg, paddingHorizontal: 24 },
  inner: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 32,
    gap: 16,
  },
  inline: {
    flexDirection: "column",
    paddingVertical: 12,
    gap: 12,
  },
  message: {
    fontSize: 16,
    fontWeight: "600",
    color: ui.textSecondary,
    textAlign: "center",
    marginTop: 4,
  },
}));
