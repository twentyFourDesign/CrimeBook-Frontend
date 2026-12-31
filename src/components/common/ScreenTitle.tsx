import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { Href } from "expo-router";
import { CrimeBookLoader } from "./CrimeBookLoader";
import { Icon } from "./Icon";
import { ScreenBackButton } from "./ScreenBackButton";
import { Heading, Text } from "./Text";
import { useTheme } from "../../theme/ThemeContext";

type Props = {
  title: string;
  subtitle?: string;
  back?: Href | true;
  onRefresh?: () => void;
  refreshing?: boolean;
  right?: React.ReactNode;
};

/** Title at the top of every main screen. */
export function ScreenTitle({ title, subtitle, back, onRefresh, refreshing, right }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      {back ? <ScreenBackButton fallbackHref={back === true ? undefined : back} /> : null}
      <View style={styles.row}>
        <Heading size={34} style={styles.title}>{title}</Heading>
        {right}
        {onRefresh ? (
          <Pressable onPress={onRefresh} disabled={refreshing} style={styles.refresh} accessibilityRole="button" accessibilityLabel="Refresh">
            {refreshing ? (
              <CrimeBookLoader size="small" barColor={colors.text} ballColor={colors.accent} />
            ) : (
              <Icon name="refresh" size={24} color={colors.text} />
            )}
          </Pressable>
        ) : null}
      </View>
      {subtitle ? <Text style={{ fontSize: 16, lineHeight: 23, color: colors.textSecondary }}>{subtitle}</Text> : null}
    </View>
  );
}

/** Loading, error and empty states for list screens, in one place so they read the same everywhere. */
export function ListState({ loading, error, empty, onRetry }: { loading?: boolean; error?: string | null; empty?: string; onRetry?: () => void }) {
  const { colors } = useTheme();
  if (loading) {
    return (
      <View style={styles.state}>
        <CrimeBookLoader size="medium" barColor={colors.text} ballColor={colors.accent} />
      </View>
    );
  }
  return (
    <View style={styles.state}>
      <Text style={{ fontSize: 17, lineHeight: 25, color: error ? colors.danger : colors.textSecondary }}>{error || empty}</Text>
      {error && onRetry ? (
        <Pressable onPress={onRetry} style={styles.retry} accessibilityRole="button">
          <Text style={{ fontSize: 17, fontWeight: "700", color: colors.accent }}>Try again</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingTop: 12, marginBottom: 20 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { flex: 1 },
  refresh: { width: 44, height: 44, alignItems: "center", justifyContent: "center", marginRight: -10 },
  state: { paddingVertical: 24, alignItems: "flex-start" },
  retry: { minHeight: 44, justifyContent: "center" },
});
