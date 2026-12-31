import React from "react";
import { View } from "react-native";
import { FlagLabel } from "./FlagLabel";
import { Heading, Text } from "../common/Text";
import { themed } from "../../theme/themed";
import { useTheme } from "../../theme/ThemeContext";

export interface ForensicSignal {
  label: string;
  score: number;
  detail: string;
}

export interface ForensicAnalysis {
  finalScore: number;
  grade: string;
  gradeColor: string;
  signals: Record<string, ForensicSignal>;
  allFlags: string[];
  reportHash: string;
}

/** The scoring engine's own names, in plain words. */
const SIGNAL_NAMES: Record<string, string> = {
  "Media Forensics": "Photos and files",
  "Geospatial Intel": "Location",
  "Temporal Integrity": "Timing",
  "Narrative Depth": "Description",
  "Identity Trust": "Account",
  "Metadata Coherence": "Details agree",
  "Report Entropy": "Wording",
};

/** Pass detailed on the officer side to show the engine's working notes under each score. */
export function ForensicBreakdown({ analysis, detailed }: { analysis: ForensicAnalysis; detailed?: boolean }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const tone = (score: number) => (score >= 70 ? colors.success : score >= 40 ? colors.warning : colors.danger);
  return (
    <View>
      <View style={styles.total}>
        <Heading size={52} style={{ color: tone(analysis.finalScore) }}>{analysis.finalScore}</Heading>
        <Text style={styles.outOf}>out of 100</Text>
      </View>

      {Object.values(analysis.signals).map((s) => (
        <View key={s.label} style={styles.signal}>
          <View style={styles.signalTop}>
            <Text style={styles.signalName}>{SIGNAL_NAMES[s.label] ?? s.label}</Text>
            <Text style={[styles.signalName, { flex: 0, color: tone(s.score) }]}>{s.score}</Text>
          </View>
          {detailed ? <Text style={styles.detail}>{s.detail}</Text> : null}
          <View style={styles.track}>
            <View style={{ height: 4, width: `${s.score}%`, backgroundColor: tone(s.score) }} />
          </View>
        </View>
      ))}

      {analysis.allFlags.length ? (
        <View style={styles.flags}>
          {analysis.allFlags.map((flag) => (
            <FlagLabel key={flag} flag={flag} style={styles.flag} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = themed((ui) => ({
  total: { flexDirection: "row", alignItems: "baseline", gap: 10, marginBottom: 12 },
  outOf: { fontSize: 17, color: ui.textSecondary },
  signal: { paddingVertical: 12, borderTopWidth: 1, borderTopColor: ui.border },
  signalTop: { flexDirection: "row", gap: 12 },
  signalName: { flex: 1, fontSize: 17, lineHeight: 24, fontWeight: "700" },
  detail: { fontSize: 15, lineHeight: 21, color: ui.textSecondary },
  track: { height: 4, backgroundColor: ui.border, marginTop: 8 },
  flags: { gap: 6, paddingTop: 14, borderTopWidth: 1, borderTopColor: ui.border },
  flag: { fontSize: 15, lineHeight: 22, color: ui.text },
}));
