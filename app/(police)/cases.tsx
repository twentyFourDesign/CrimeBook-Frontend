import { RefreshControl, ScrollView, StyleSheet } from "react-native";
import { Text } from "../../src/components/common/Text";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { PoliceShell } from "../../src/components/police/PoliceShell";
import { fetchPoliceCases } from "../../src/auth/api";
import { useAppDataCache } from "../../src/cache/AppDataCacheContext";
import { useCachedData } from "../../src/hooks/useCachedData";
import { LineStop } from "../../src/components/common/Line";
import { ListState, ScreenTitle } from "../../src/components/common/ScreenTitle";
import { crimeIcon } from "../../src/constants/crimeIcons";
import { crimeLabel, sentenceCase } from "../../src/constants/labels";
import { useTheme } from "../../src/theme/ThemeContext";

export default function PoliceCasesScreen() {
  const router = useRouter();
  const { setPoliceCases } = useAppDataCache();
  const { colors, isDark } = useTheme();

  const {
    data: casesData,
    loading,
    revalidating,
    error,
    refresh
  } = useCachedData(
    "policeCases",
    async () => {
      const res = await fetchPoliceCases();
      return res.cases ?? [];
    },
    setPoliceCases
  );

  const cases = casesData ?? [];

  return (
    <PoliceShell>
      <StatusBar style={isDark ? "light" : "dark"} />
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={revalidating}
              onRefresh={refresh}
              tintColor={colors.accent}
            />
          }
        >
          <ScreenTitle
            title="Cases"
            subtitle={cases.length ? `${cases.length} assigned to you` : undefined}
            onRefresh={refresh}
            refreshing={revalidating}
          />

          {!cases.length ? (
            <ListState loading={loading} error={error} empty="No cases are assigned to you yet." onRetry={refresh} />
          ) : null}

          {cases.map((c, i) => (
            <LineStop
              key={c.id}
              icon={crimeIcon(c.report.crimeCategory)}
              title={crimeLabel(c.report)}
              place={c.report.locationLabel || c.report.locationAddress || "Location unknown"}
              note={STATUS[c.status] ?? sentenceCase(c.status)}
              last={i === cases.length - 1}
              onPress={() => router.push({ pathname: "/(police)/investigation/[id]", params: { id: c.id } })}
            >
              <Text style={{ fontSize: 15, lineHeight: 21, color: colors.textSecondary }}>
                {c.caseNumber}, opened {new Date(c.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
              </Text>
            </LineStop>
          ))}
        </ScrollView>
    </PoliceShell>
  );
}

const STATUS: Record<string, string> = {
  RESPONDING: "Responding",
  INVESTIGATING: "Investigating",
  SUSPECT_DETAINED: "Suspect detained",
  SUSPECT_ARRESTED: "Suspect arrested",
  CLOSED: "Closed",
  COLD_CASE: "Cold case",
};

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingBottom: 32 },
});
