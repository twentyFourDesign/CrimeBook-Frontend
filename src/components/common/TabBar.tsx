import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, type Href } from "expo-router";
import { Icon, type IconName } from "./Icon";
import { useKeyboardOpen } from "./KeyboardArea";
import { Text } from "./Text";
import { useTheme } from "../../theme/ThemeContext";

export type Tab = { label: string; icon: IconName; href: Href; active: boolean };

export function TabBar({ tabs }: { tabs: Tab[] }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  // Leaves the room above the keyboard to the field being typed in.
  if (useKeyboardOpen()) return null;
  return (
    <View style={[styles.bar, { backgroundColor: colors.surfaceFaint, paddingBottom: Math.max(insets.bottom, 6) }]}>
      {tabs.map((t) => {
        const color = t.active ? colors.text : colors.textSecondary;
        return (
          <Pressable
            key={t.label}
            style={styles.tab}
            onPress={() => router.replace(t.href)}
            accessibilityRole="tab"
            accessibilityLabel={t.label}
            accessibilityState={{ selected: t.active }}
          >
            <Icon name={t.active ? t.icon : (`${t.icon}-outline` as IconName)} size={24} color={color} />
            <Text style={{ fontSize: 13, lineHeight: 17, fontWeight: t.active ? "700" : "500", color }} numberOfLines={1} maxFontSizeMultiplier={1.3}>
              {t.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", paddingTop: 6 },
  tab: { flex: 1, alignItems: "center", justifyContent: "center", gap: 3, minHeight: 56 },
});
