import React from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { CrimeBookLoader } from "./CrimeBookLoader";
import { Icon } from "./Icon";
import { ScreenBackButton } from "./ScreenBackButton";
import { Heading, Text } from "./Text";
import { CRIME_ICONS } from "../../constants/crimeIcons";
import { crimeLabel } from "../../constants/labels";
import { useTheme } from "../../theme/ThemeContext";

type Option = { id: string; label: string };

const CATEGORIES: Option[] = [
  { id: "all", label: "All" },
  ...Object.keys(CRIME_ICONS).map((c) => ({ id: c.toLowerCase(), label: crimeLabel({ crimeCategory: c }) })),
];
const STATUSES: Option[] = [
  { id: "all", label: "Any" },
  { id: "active", label: "Open" },
  { id: "solved", label: "Solved" },
];
const TIMES: Option[] = [
  { id: "all", label: "Any time" },
  { id: "6h", label: "Last 6 hours" },
  { id: "24h", label: "Last 24 hours" },
  { id: "7d", label: "Last 7 days" },
];

/** A row of choices; the chosen one is a solid block. */
export function Choices({ options, value, onChange, label }: { options: Option[]; value: string; onChange: (id: string) => void; label?: string }) {
  const { colors } = useTheme();
  return (
    <View>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.choices} style={styles.scroll}>
        {options.map((o) => {
          const on = o.id === value;
          return (
            <Pressable
              key={o.id}
              onPress={() => onChange(o.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={[styles.choice, { backgroundColor: on ? colors.fill : colors.surfaceFaint }]}
            >
              <Text style={{ fontSize: 16, fontWeight: "600", color: on ? colors.onFill : colors.text }}>{o.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

type FilterProps = {
  category: string;
  status: string;
  time: string;
  onCategory: (id: string) => void;
  onStatus: (id: string) => void;
  onTime: (id: string) => void;
};

export function MapFilters(p: FilterProps) {
  return (
    <View style={{ gap: 12, marginTop: 14 }}>
      <Choices label="Crime" options={CATEGORIES} value={p.category} onChange={p.onCategory} />
      <Choices label="Status" options={STATUSES} value={p.status} onChange={p.onStatus} />
      <Choices label="When" options={TIMES} value={p.time} onChange={p.onTime} />
    </View>
  );
}

type PanelProps = {
  title: string;
  subtitle: string;
  busy?: boolean;
  back?: boolean;
  filtersOpen?: boolean;
  onFilters?: () => void;
  children?: React.ReactNode;
};

/** The block above a full-screen map: what it shows, and how to narrow it. */
export function MapPanel({ title, subtitle, busy, back, filtersOpen, onFilters, children }: PanelProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.panel, { backgroundColor: colors.bg }]}>
      <View style={styles.top}>
        {back ? <ScreenBackButton fallbackHref="/(citizen)/home" /> : null}
        <Heading size={28} style={{ flex: 1 }}>{title}</Heading>
        {busy ? <CrimeBookLoader size="small" barColor={colors.text} ballColor={colors.accent} /> : null}
        {onFilters ? (
          <Pressable
            onPress={onFilters}
            accessibilityRole="button"
            accessibilityLabel={filtersOpen ? "Hide filters" : "Show filters"}
            accessibilityState={{ expanded: filtersOpen }}
            style={[styles.filter, { backgroundColor: filtersOpen ? colors.fill : colors.surfaceFaint }]}
          >
            <Icon name="filter" size={24} color={filtersOpen ? colors.onFill : colors.text} />
          </Pressable>
        ) : null}
      </View>
      <Text style={{ fontSize: 16, lineHeight: 23, color: colors.textSecondary }}>{subtitle}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14 },
  top: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 48 },
  filter: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 15, lineHeight: 21, fontWeight: "600", marginBottom: 6 },
  scroll: { marginHorizontal: -20 },
  choices: { gap: 8, paddingHorizontal: 20 },
  choice: { minHeight: 44, paddingHorizontal: 16, justifyContent: "center" },
});
