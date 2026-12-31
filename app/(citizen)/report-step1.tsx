import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "../../src/components/common/Icon";
import { ScreenBackButton } from "../../src/components/common/ScreenBackButton";
import { Heading, Text, TextInput } from "../../src/components/common/Text";
import { ReportContinueButton } from "../../src/components/report/ReportContinueButton";
import { ReportFooter } from "../../src/components/report/ReportFooter";
import { crimeIcon, type CrimeCategory } from "../../src/constants/crimeIcons";
import { useReportDraft } from "../../src/report/ReportDraftContext";
import { useTheme } from "../../src/theme/ThemeContext";

type Crime = { id: string; label: string; category: CrimeCategory };

const GROUPS: { title: string; crimes: Crime[] }[] = [
  {
    title: "Someone was harmed or threatened",
    crimes: [
      { id: "robbery", label: "Robbery", category: "ROBBERY" },
      { id: "assault", label: "Assault", category: "ASSAULT" },
      { id: "kidnapping", label: "Kidnapping", category: "KIDNAPPING" },
      { id: "homicide", label: "Homicide", category: "HOMICIDE" },
      { id: "missing", label: "Missing person", category: "MISSING_PERSON" },
      { id: "stalking", label: "Stalking", category: "STALKING" },
      { id: "harassment", label: "Harassment", category: "HARASSMENT" },
      { id: "domestic", label: "Domestic violence", category: "DOMESTIC_VIOLENCE" },
    ],
  },
  {
    title: "Property or money",
    crimes: [
      { id: "theft", label: "Theft", category: "THEFT" },
      { id: "burglary", label: "Burglary", category: "BURGLARY" },
      { id: "fraud", label: "Fraud", category: "FRAUD" },
      { id: "arson", label: "Arson", category: "ARSON" },
      { id: "vandalism", label: "Vandalism", category: "VANDALISM" },
      { id: "cyber", label: "Cybercrime", category: "CYBERCRIME" },
      { id: "vehicle", label: "Vehicle crime", category: "VEHICLE_CRIME" },
    ],
  },
  {
    title: "Something in the area",
    crimes: [
      { id: "disturbance", label: "Disturbance", category: "DISTURBANCE" },
      { id: "traffic", label: "Traffic crime", category: "TRAFFIC_CRIME" },
      { id: "drugs", label: "Drug activity", category: "DRUG_ACTIVITY" },
      { id: "weapon", label: "Weapon violation", category: "WEAPON_VIOLATION" },
      { id: "suspicious", label: "Suspicious activity", category: "SUSPICIOUS_ACTIVITY" },
      { id: "other", label: "Something else", category: "OTHER" },
    ],
  },
];

export default function ReportStep1() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { draft, updateDraft } = useReportDraft();
  const [selected, setSelected] = useState<string | null>(draft.crimeSlug);
  const [otherText, setOtherText] = useState(draft.otherCrimeType);

  const next = (id: string, other = "") => {
    updateDraft({ crimeSlug: id, otherCrimeType: other });
    router.push("/(citizen)/report-step2");
  };

  const pick = (id: string) => {
    setSelected(id);
    // "Something else" needs a description first. Every other choice goes straight on.
    if (id !== "other") next(id);
  };

  const bands = [
    { bg: colors.fill, fg: colors.onFill },
    { bg: colors.fillAlt, fg: colors.onFill },
    { bg: colors.accentSoft, fg: colors.text },
  ];
  // In dark mode the first two blues are too close together, so the first band drops to the page colour.
  if (isDark) bands[0] = { bg: colors.surface, fg: colors.onFill };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 12) + 4 }]}>
        <ScreenBackButton fallbackHref="/(citizen)/home" />
        <Text accessibilityRole="header" style={styles.title}>What happened?</Text>
        <Text style={{ fontSize: 16, color: colors.textSecondary }}>1 of 6</Text>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        {GROUPS.map((g, i) => (
          <View
            key={g.title}
            style={[
              styles.band,
              { backgroundColor: bands[i].bg },
              i === GROUPS.length - 1 && selected !== "other" && { paddingBottom: 12 + insets.bottom },
            ]}
          >
            <Heading size={24} style={{ color: bands[i].fg, marginBottom: 4 }}>{g.title}</Heading>
            <View style={styles.words}>
              {g.crimes.map((c) => {
                const on = selected === c.id;
                const fg = on ? (isDark ? colors.bg : colors.text) : bands[i].fg;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => pick(c.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={c.label}
                    style={({ pressed }) => [
                      styles.word,
                      on && { backgroundColor: "#FFFFFF" },
                      pressed && { opacity: 0.6 },
                    ]}
                  >
                    <Icon name={crimeIcon(c.category)} size={22} color={fg} />
                    <Text style={[styles.wordText, { color: fg }]}>{c.label}</Text>
                  </Pressable>
                );
              })}
            </View>
            {selected === "other" && g.crimes.some((c) => c.id === "other") ? (
              <TextInput
                autoFocus
                style={[styles.input, { backgroundColor: colors.bg, borderColor: colors.borderStrong }]}
                placeholder="Tell us what it was, e.g. identity theft"
                accessibilityLabel="What was it?"
                value={otherText}
                onChangeText={setOtherText}
              />
            ) : null}
          </View>
        ))}
      </ScrollView>

      {selected === "other" ? (
        <ReportFooter>
          <ReportContinueButton disabled={!otherText.trim()} onPress={() => next("other", otherText.trim())} />
        </ReportFooter>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingBottom: 6 },
  title: { flex: 1, fontSize: 22, lineHeight: 28, fontWeight: "700" },
  band: { flexGrow: 1, paddingHorizontal: 20, paddingVertical: 12 },
  words: { flexDirection: "row", flexWrap: "wrap", columnGap: 6, marginHorizontal: -8 },
  word: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 8 },
  wordText: { fontSize: 17, lineHeight: 22, fontWeight: "600" },
  input: { marginTop: 10, minHeight: 52, borderWidth: 1, paddingHorizontal: 14, fontSize: 17 },
});
