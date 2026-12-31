import { useMemo } from "react";
import { RefreshControl, SectionList, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { ListState, ScreenTitle } from "../../src/components/common/ScreenTitle";
import { Heading } from "../../src/components/common/Text";
import { IncidentStop } from "../../src/components/police/IncidentStop";
import { PoliceShell } from "../../src/components/police/PoliceShell";
import { useAuth } from "../../src/auth/AuthContext";
import { fetchPoliceIncidentsForMap } from "../../src/auth/api";
import type { PoliceIncidentForMap } from "../../src/auth/types";
import { useAppDataCache } from "../../src/cache/AppDataCacheContext";
import { useCachedData } from "../../src/hooks/useCachedData";
import { useTheme } from "../../src/theme/ThemeContext";

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
}

export default function PoliceIncidentsList() {
  const { user } = useAuth();
  return user ? <Incidents /> : null;
}

function Incidents() {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const { setPoliceIncidents } = useAppDataCache();

  const { data, loading, revalidating, error, refresh } = useCachedData(
    "policeIncidents",
    async () => {
      const res = await fetchPoliceIncidentsForMap();
      return res.incidents ?? [];
    },
    setPoliceIncidents
  );
  const incidents = data ?? [];

  const sections = useMemo(() => {
    const days = new Map<string, PoliceIncidentForMap[]>();
    for (const inc of incidents) {
      const label = dayLabel(inc.createdAt);
      days.set(label, [...(days.get(label) ?? []), inc]);
    }
    return [...days].map(([title, items]) => ({ title, data: items }));
  }, [incidents]);

  return (
    <PoliceShell>
      <StatusBar style={isDark ? "light" : "dark"} />
      <SectionList
        sections={sections}
        keyExtractor={(i) => i.id}
        contentContainerStyle={styles.container}
        stickySectionHeadersEnabled={false}
        refreshControl={<RefreshControl refreshing={revalidating} onRefresh={refresh} tintColor={colors.accent} />}
        ListHeaderComponent={
          <ScreenTitle
            title="Incidents"
            subtitle={incidents.length ? `${incidents.length} ${incidents.length === 1 ? "report" : "reports"}` : undefined}
            onRefresh={refresh}
            refreshing={revalidating}
          />
        }
        ListEmptyComponent={<ListState loading={loading} error={error} empty="No incidents yet. Pull down to refresh." onRetry={refresh} />}
        renderSectionHeader={({ section }) => <Heading size={24} style={styles.day}>{section.title}</Heading>}
        renderItem={({ item, index, section }) => (
          <IncidentStop incident={item} from={user?.officerLocation} last={index === section.data.length - 1} full />
        )}
      />
    </PoliceShell>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingBottom: 32 },
  day: { marginTop: 6, marginBottom: 14 },
});
