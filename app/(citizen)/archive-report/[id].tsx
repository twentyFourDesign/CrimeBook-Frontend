import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Linking, ScrollView, TouchableOpacity, View } from "react-native";
import { Text } from "../../../src/components/common/Text";
import { useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { fetchArchiveReport, type ArchiveIncident } from "../../../src/auth/api";
import { CitizenShell } from "../../../src/components/citizen/CitizenShell";
import { ScreenBackButton } from "../../../src/components/common/ScreenBackButton";
import {
  archiveFigures,
  archiveGroup,
  archivePlace,
  formatDate,
  sentence,
} from "../../../src/components/community/archive-helpers";
import { picturedSource, ReportPlaceholder, SourceImage } from "../../../src/components/community/SourceImage";
import { themed } from "../../../src/theme/themed";
import { useTheme } from "../../../src/theme/ThemeContext";

function Row({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

/** Read-only report for an archive record. No votes, comments or police actions: nobody filed it. */
export default function ArchiveReportScreen() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [report, setReport] = useState<ArchiveIncident | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setReport((await fetchArchiveReport(id)).report);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the report");
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const pictured = report ? picturedSource(report) : undefined;
  const figures = report ? archiveFigures(report) : [];

  return (
    <CitizenShell>
      <StatusBar style="auto" />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
        <View style={styles.back}>
          <ScreenBackButton fallbackHref="/(citizen)/crime-archive" />
        </View>
        {error && (
          <TouchableOpacity onPress={load} accessibilityRole="button">
            <Text style={styles.link}>{error}. Tap to try again.</Text>
          </TouchableOpacity>
        )}
        {!report && !error && <ActivityIndicator color={ui.accent} />}
        {report && (
          <>
            <Text style={styles.credit}>Archive report</Text>
            <Text style={styles.title}>{report.title}</Text>
            {pictured ? <SourceImage source={pictured} /> : <ReportPlaceholder />}
            <Text style={styles.body}>{report.summary}</Text>
            {report.reviewStatus === "UNREVIEWED" && (
              <Text style={styles.warning}>Not yet checked by a person against its source.</Text>
            )}

            <View style={styles.card}>
              <Row label="Reported by" value={report.reportedBy} />
              <Row label="Date" value={formatDate(report)} />
              <Row label="Place" value={archivePlace(report)} />
              <Row label="Type" value={sentence(report.eventType)} />
              <Row label="People harmed" value={figures.length ? figures.join(", ") : "No figures in the source"} />
              <Row label="Group" value={archiveGroup(report)} />
              {report.note && <Row label="Note" value={report.note} />}
              <Row label="Reference" value={report.reference} />
            </View>

            <Text style={styles.heading}>{report.sources.length === 1 ? "Source" : "Sources"}</Text>
            {report.sources.map((s) => (
              <TouchableOpacity
                key={s.url}
                style={styles.card}
                accessibilityRole="link"
                onPress={() => Linking.openURL(s.url).catch(() => null)}
              >
                <Text style={styles.link}>{s.title ?? s.publisher}</Text>
                <Text style={styles.label}>{[s.publisher, s.publishedOn].filter(Boolean).join(", ")}</Text>
              </TouchableOpacity>
            ))}
          </>
        )}
      </ScrollView>
    </CitizenShell>
  );
}

const useStyles = themed((ui) => ({
  scroll: { flex: 1 },
  container: { paddingHorizontal: 20, paddingBottom: 32, gap: 12 },
  back: { marginTop: 8 },
  credit: { fontSize: 15, fontWeight: "700", color: ui.accent },
  title: { fontSize: 34, lineHeight: 41, fontWeight: "700", color: ui.text },
  body: { fontSize: 18, color: ui.text, lineHeight: 28 },
  warning: { fontSize: 16, lineHeight: 23, color: ui.warning, backgroundColor: ui.warningBg, padding: 12 },
  heading: { fontSize: 26, lineHeight: 32, fontWeight: "700", color: ui.text, marginTop: 24, marginBottom: 14 },
  card: { borderTopWidth: 1, borderTopColor: ui.border, paddingTop: 4 },
  row: { flexDirection: "row", gap: 16, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: ui.border },
  label: { flex: 2, fontSize: 16, lineHeight: 23, color: ui.textSecondary },
  value: { flex: 3, fontSize: 16, color: ui.text, lineHeight: 23, fontWeight: "600" },
  link: { fontSize: 16, color: ui.accent, textDecorationLine: "underline" },
}));
