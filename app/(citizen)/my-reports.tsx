import { RefreshControl, ScrollView, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { CitizenShell } from "../../src/components/citizen/CitizenShell";
import { LineStop } from "../../src/components/common/Line";
import { ListState, ScreenTitle } from "../../src/components/common/ScreenTitle";
import { Slab } from "../../src/components/common/Slab";
import { useAuth } from "../../src/auth/AuthContext";
import { fetchMyReports } from "../../src/auth/api";
import { useAppDataCache } from "../../src/cache/AppDataCacheContext";
import { crimeIcon } from "../../src/constants/crimeIcons";
import { crimeLabel, statusColor, statusLabel } from "../../src/constants/labels";
import { useCachedData } from "../../src/hooks/useCachedData";
import { useReportDraft } from "../../src/report/ReportDraftContext";
import { useTheme } from "../../src/theme/ThemeContext";

export default function MyReportsScreen() {
  const { user } = useAuth();
  return user ? <MyReports /> : null;
}

function MyReports() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { resetDraft } = useReportDraft();
  const { setCitizenReports } = useAppDataCache();
  const { data, loading, revalidating, error, refresh } = useCachedData(
    "citizenReports",
    async () => {
      const res = await fetchMyReports();
      return res.reports ?? [];
    },
    setCitizenReports
  );
  const reports = data ?? [];

  return (
    <CitizenShell>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={revalidating} onRefresh={refresh} tintColor={colors.accent} />}
      >
        <ScreenTitle title="Your reports" />
        {!reports.length ? (
          <ListState loading={loading} error={error} empty="You haven't reported anything yet." onRetry={refresh} />
        ) : null}
        {reports.map((r, i) => (
          <LineStop
            key={r.id}
            icon={crimeIcon(r.crimeCategory)}
            title={crimeLabel(r)}
            place={r.locationLabel || r.locationAddress || "Location not set"}
            note={r.status === "SUBMITTED" ? "Sent, waiting for review" : statusLabel(r.status)}
            noteColor={statusColor(r.status, colors)}
            aside={new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
            last={i === reports.length - 1}
            onPress={() => router.push(`/(citizen)/report-detail/${r.id}`)}
          />
        ))}
      </ScrollView>
      <Slab
        label="Report a crime"
        icon="add"
        onPress={() => {
          resetDraft();
          router.push("/(citizen)/report-step1");
        }}
      />
    </CitizenShell>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingBottom: 28 },
});
