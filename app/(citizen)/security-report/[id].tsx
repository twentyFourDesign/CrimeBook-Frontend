import { useCallback, useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams, useRouter } from "expo-router";
import { fetchSecurityReport, markSecurityReportRead, type SecurityReport } from "../../../src/auth/api";
import { CitizenShell } from "../../../src/components/citizen/CitizenShell";
import { LineStop } from "../../../src/components/common/Line";
import { Fact, Section } from "../../../src/components/common/ProfileParts";
import { ListState, ScreenTitle } from "../../../src/components/common/ScreenTitle";
import { Text } from "../../../src/components/common/Text";
import { crimeIcon } from "../../../src/constants/crimeIcons";
import { crimeLabel } from "../../../src/constants/labels";
import { themed } from "../../../src/theme/themed";

const BEFORE = { DAILY: "the day before", WEEKLY: "the week before", MONTHLY: "the month before" };

function change({ summary: s, frequency }: SecurityReport) {
  if (s.total === s.previousTotal) return `The same number as ${BEFORE[frequency]}.`;
  return `${s.total > s.previousTotal ? "Up" : "Down"} from ${s.previousTotal} ${BEFORE[frequency]}.`;
}

export default function SecurityReportScreen() {
  const styles = useStyles();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [report, setReport] = useState<SecurityReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetchSecurityReport(id);
      setReport(res.report);
      if (!res.report.isRead) markSecurityReportRead(id).catch(() => undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the report");
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const s = report?.summary;
  const lastRecent = s ? s.recent.length - 1 : 0;

  return (
    <CitizenShell>
      <StatusBar style="auto" />
      <ScrollView contentContainerStyle={styles.container}>
        <ScreenTitle
          title={s ? (s.total ? `${s.total} ${s.total === 1 ? "crime" : "crimes"} reported near home` : "No crimes reported near home") : "Security report"}
          subtitle={report && s ? `${report.period}, within ${s.radiusKm} km` : undefined}
          back="/(citizen)/security-reports"
        />
        {!report ? <ListState loading={!error} error={error} onRetry={load} /> : null}

        {report && s ? (
          <>
            {s.total ? (
              <>
                <Text style={styles.body}>{change(report)}</Text>
                <Text style={styles.body}>
                  {s.confirmed
                    ? `${s.confirmed} of ${s.total} confirmed by neighbours or police. Treat the rest as unconfirmed.`
                    : "None has been confirmed by neighbours or police yet."}
                </Text>
                <Section title="By type">
                  {s.types.map((t) => (
                    <Fact key={t.category} label={crimeLabel({ crimeCategory: t.category })} value={String(t.count)} />
                  ))}
                </Section>
                <Section title="Most recent">
                  {s.recent.map((r, i) => (
                    <LineStop
                      key={r.id}
                      icon={crimeIcon(r.category)}
                      title={crimeLabel({ crimeCategory: r.category })}
                      place={r.direction ? `About ${r.distanceKm} km ${r.direction} of home` : "Within 1 km of home"}
                      note={r.confirmed ? "Confirmed" : undefined}
                      aside={new Date(r.reportedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                      last={i === lastRecent}
                      onPress={() => router.push(`/(citizen)/community-report/${r.id}`)}
                    />
                  ))}
                </Section>
              </>
            ) : (
              <Text style={styles.body}>
                This only covers what people reported on CrimeBook, so it does not mean that nothing happened.
              </Text>
            )}
            <View style={styles.help}>
              <Text style={styles.helpText}>In danger now? Call 112, or use SOS on the home screen.</Text>
            </View>
          </>
        ) : null}
      </ScrollView>
    </CitizenShell>
  );
}

const useStyles = themed((ui) => ({
  container: { paddingHorizontal: 20, paddingBottom: 40 },
  body: { fontSize: 17, lineHeight: 25, marginBottom: 6 },
  help: { marginTop: 28, padding: 16, backgroundColor: ui.surfaceFaint },
  helpText: { fontSize: 16, lineHeight: 23, fontWeight: "600" },
}));
