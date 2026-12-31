import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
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

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

/** Read-only report for an archive record. No votes, comments or police actions: nobody filed it. */
export default function ArchiveReportScreen() {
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

  const figures = report ? archiveFigures(report) : [];

  return (
    <CitizenShell>
      <StatusBar style="dark" />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
        <View style={styles.back}>
          <ScreenBackButton fallbackHref="/(citizen)/crime-archive" />
        </View>
        {error && (
          <TouchableOpacity onPress={load} accessibilityRole="button">
            <Text style={styles.link}>{error}. Tap to try again.</Text>
          </TouchableOpacity>
        )}
        {!report && !error && <ActivityIndicator color="#0F766E" />}
        {report && (
          <>
            <Text style={styles.credit}>Archive report</Text>
            <Text style={styles.title}>{report.title}</Text>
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

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: "#F8FAFF" },
  container: { paddingHorizontal: 20, paddingBottom: 32, gap: 12 },
  back: { marginTop: 8 },
  credit: { fontSize: 13, fontWeight: "700", color: "#0F766E" },
  title: { fontSize: 22, fontWeight: "800", color: "#0F172A" },
  body: { fontSize: 15, color: "#0F172A", lineHeight: 22 },
  warning: { fontSize: 14, lineHeight: 20, color: "#92400E", backgroundColor: "#FEF9C3", borderRadius: 12, padding: 12 },
  heading: { fontSize: 16, fontWeight: "700", color: "#0F172A", marginTop: 4 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 16,
    gap: 12,
  },
  row: { gap: 2 },
  label: { fontSize: 13, color: "#64748B" },
  value: { fontSize: 15, color: "#0F172A", lineHeight: 21 },
  link: { fontSize: 15, color: "#2563EB", textDecorationLine: "underline" },
});
