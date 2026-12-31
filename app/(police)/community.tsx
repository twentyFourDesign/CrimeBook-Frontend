import { useMemo } from "react";
import { RefreshControl, ScrollView, StyleSheet } from "react-native";
import { Text } from "../../src/components/common/Text";
import { LineStop } from "../../src/components/common/Line";
import { ListState, ScreenTitle } from "../../src/components/common/ScreenTitle";
import { getConfirmations } from "../../src/components/community/feed-helpers";
import { crimeIcon } from "../../src/constants/crimeIcons";
import { timeAgo } from "../../src/constants/geo";
import { crimeLabel, statusColor, statusLabel } from "../../src/constants/labels";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { PoliceShell } from "../../src/components/police/PoliceShell";
import { fetchFeedReports } from "../../src/auth/api";
import { useAppDataCache } from "../../src/cache/AppDataCacheContext";
import { useCachedData } from "../../src/hooks/useCachedData";
import { useTheme } from "../../src/theme/ThemeContext";


export default function PoliceFeedScreen() {
  const router = useRouter();
  const { setFeedReports } = useAppDataCache();
  const { colors, animValue, isDark } = useTheme();

  const {
    data: reportsData,
    loading,
    revalidating,
    error,
    refresh
  } = useCachedData(
    "feedReports",
    async () => {
      const res = await fetchFeedReports();
      return res.reports ?? [];
    },
    setFeedReports
  );

  const reports = reportsData ?? [];

  const total = reports?.length ?? 0;
  const verifiedCount = useMemo(
    () => (reports ?? []).filter((r) => r.isPoliceVerified).length,
    [reports]
  );

  return (
    <PoliceShell>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={revalidating} onRefresh={refresh} tintColor={colors.accent} />}
      >
        <ScreenTitle
          title="Community feed"
          subtitle={total ? `${total} reports, ${verifiedCount} verified by police` : undefined}
          onRefresh={refresh}
          refreshing={revalidating}
        />
        {!reports.length ? (
          <ListState loading={loading} error={error} empty="No community reports yet." onRetry={refresh} />
        ) : null}
        {reports.map((r, i) => (
          <LineStop
            key={r.id}
            icon={crimeIcon(r.crimeCategory)}
            title={crimeLabel(r)}
            place={r.locationLabel || r.locationAddress || "Location unknown"}
            note={statusLabel(r.status)}
            noteColor={statusColor(r.status, colors)}
            aside={timeAgo(r.createdAt)}
            last={i === reports.length - 1}
            onPress={() => router.push({ pathname: "/(police)/incident-report", params: { id: r.id } })}
          >
            {r.description ? (
              <Text style={styles.body} numberOfLines={2}>{r.description}</Text>
            ) : null}
            <Text style={{ fontSize: 15, lineHeight: 21, color: colors.textSecondary }}>{getConfirmations(r)}</Text>
          </LineStop>
        ))}
      </ScrollView>
    </PoliceShell>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingBottom: 32 },
  body: { fontSize: 16, lineHeight: 23, marginTop: 4 },
});
