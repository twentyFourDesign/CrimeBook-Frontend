import { useCallback, useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CitizenShell } from "../../src/components/citizen/CitizenShell";
import { HomeMap } from "../../src/components/citizen/HomeMap";
import { ProgressLine, reportStages } from "../../src/components/common/Line";
import { Slab } from "../../src/components/common/Slab";
import { Skeleton } from "../../src/components/common/Skeleton";
import { LinkRow } from "../../src/components/common/LinkRow";
import { Heading, Text } from "../../src/components/common/Text";
import { Wordmark } from "../../src/components/common/Wordmark";
import { useAuth } from "../../src/auth/AuthContext";
import { fetchAssistantStatus, fetchMyReports, fetchSecurityReports, type SecurityReport } from "../../src/auth/api";
import { useAppDataCache } from "../../src/cache/AppDataCacheContext";
import { crimeLabel } from "../../src/constants/labels";
import { useCachedData } from "../../src/hooks/useCachedData";
import { useReportDraft } from "../../src/report/ReportDraftContext";
import { useTheme } from "../../src/theme/ThemeContext";

export default function CitizenHome() {
  const { user } = useAuth();
  return user ? <Home /> : null;
}

function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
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
  const latest = reports[0];

  const [unread, setUnread] = useState<SecurityReport | null>(null);
  useFocusEffect(
    useCallback(() => {
      fetchSecurityReports()
        .then((r) => setUnread(r.reports.find((x) => !x.isRead) ?? null))
        .catch(() => undefined);
    }, [])
  );

  // Hidden until the assistant is switched on for the live site.
  const [assistant, setAssistant] = useState(false);
  useEffect(() => {
    fetchAssistantStatus()
      .then((r) => setAssistant(r.available))
      .catch(() => null);
  }, []);

  return (
    <CitizenShell bleed>
      <StatusBar style={isDark ? "light" : "dark"} />
      {/* The map gives up height first, so Report and SOS stay in view on small phones. */}
      <View style={{ height: Math.max(170, Math.min(340, height * 0.38)) }}>
        <HomeMap reports={reports} />
        <View style={[styles.logo, { paddingTop: insets.top + 10, backgroundColor: colors.bg }]} pointerEvents="none">
          <Wordmark width={112} color={colors.text} />
        </View>
      </View>

      <View style={styles.actions}>
        <Slab
          tall
          label="Report a crime"
          icon="add"
          style={styles.report}
          onPress={() => {
            resetDraft();
            router.push("/(citizen)/report-step1");
          }}
        />
        <Slab tall label="SOS" icon="siren" tone="sos" style={styles.sos} onPress={() => router.push("/(citizen)/sos")} />
      </View>
      {assistant ? (
        <Slab
          tone="quiet"
          icon="chatbubbles"
          label="Ask about safety"
          trailing="arrow-forward"
          onPress={() => router.push("/(citizen)/assistant")}
        />
      ) : null}

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={revalidating} onRefresh={refresh} tintColor={colors.accent} />}
      >
        {unread ? (
          <View style={styles.unread}>
            <LinkRow
              icon="notifications"
              title="New security report"
              detail={unread.period}
              onPress={() => router.push(`/(citizen)/security-report/${unread.id}`)}
            />
          </View>
        ) : null}
        {loading && !latest ? (
          <View style={{ gap: 14 }}>
            <Skeleton width={220} height={30} />
            <Skeleton width={260} height={18} />
            <Skeleton width={200} height={18} />
          </View>
        ) : error && !latest ? (
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 16, lineHeight: 23, color: colors.danger }}>{error}</Text>
            <TouchableOpacity onPress={refresh} style={styles.link} accessibilityRole="button">
              <Text style={[styles.linkText, { color: colors.accent }]}>Try again</Text>
            </TouchableOpacity>
          </View>
        ) : latest ? (
          <>
            <View style={styles.titleRow}>
              <Heading size={27} style={styles.title} numberOfLines={2}>{crimeLabel(latest)}</Heading>
              <TouchableOpacity onPress={() => router.replace("/(citizen)/my-reports")} style={styles.link} accessibilityRole="button">
                <Text style={[styles.linkText, { color: colors.accent }]}>
                  {reports.length > 1 ? `All ${reports.length}` : "Reports"}
                </Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.place, { color: colors.textSecondary }]} numberOfLines={1}>
              {latest.locationLabel || latest.locationAddress || "Location not set"}
            </Text>
            <TouchableOpacity
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Open your latest report"
              onPress={() => router.push(`/(citizen)/report-detail/${latest.id}`)}
            >
              <ProgressLine stages={reportStages(latest)} />
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Heading size={27}>No reports yet</Heading>
            <Text style={[styles.place, { color: colors.textSecondary }]}>
              When you report a crime, you can follow its progress here.
            </Text>
          </>
        )}
      </ScrollView>
    </CitizenShell>
  );
}

const styles = StyleSheet.create({
  logo: { position: "absolute", left: 0, top: 0, paddingHorizontal: 20, paddingBottom: 10 },
  actions: { flexDirection: "row" },
  report: { flex: 1.75 },
  sos: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 24 },
  unread: { marginTop: -14, marginBottom: 6 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { flex: 1 },
  place: { fontSize: 16, lineHeight: 23, marginBottom: 14 },
  link: { minHeight: 44, justifyContent: "center" },
  linkText: { fontSize: 16, fontWeight: "700" },
});
