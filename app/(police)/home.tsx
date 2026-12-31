import { useMemo } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { Icon } from "../../src/components/common/Icon";
import { ListState, ScreenTitle } from "../../src/components/common/ScreenTitle";
import { Slab } from "../../src/components/common/Slab";
import { Heading, Text } from "../../src/components/common/Text";
import { IncidentStop } from "../../src/components/police/IncidentStop";
import { PoliceShell } from "../../src/components/police/PoliceShell";
import { useAuth } from "../../src/auth/AuthContext";
import { fetchPoliceIncidentsForMap } from "../../src/auth/api";
import { useAppDataCache } from "../../src/cache/AppDataCacheContext";
import { useCachedData } from "../../src/hooks/useCachedData";
import { useTheme } from "../../src/theme/ThemeContext";

const CLOSED = ["RESOLVED", "POLICE_RESOLVED", "REJECTED", "ARCHIVED"];

export default function PoliceHome() {
  const { user } = useAuth();
  return user ? <Home /> : null;
}

function Home() {
  const router = useRouter();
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
  const open = useMemo(() => incidents.filter((i) => !CLOSED.includes(i.status)), [incidents]);
  const shown = open.slice(0, 8);

  return (
    <PoliceShell>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={revalidating} onRefresh={refresh} tintColor={colors.accent} />}
      >
        <View style={styles.pad}>
          <ScreenTitle
            title="On duty"
            subtitle={
              loading && !incidents.length
                ? undefined
                : `${open.length} open ${open.length === 1 ? "incident" : "incidents"}, ${incidents.length} reported in all`
            }
            right={
              <Pressable onPress={() => router.push("/(police)/profile")} style={styles.profile} accessibilityRole="button" accessibilityLabel="Your profile">
                <Icon name="person-circle" size={36} color={colors.text} />
              </Pressable>
            }
          />
        </View>

        <Slab label="SOS alerts" icon="siren" tone="sos" trailing="arrow-forward" onPress={() => router.push("/(police)/sos-active")} style={styles.sos} />

        <View style={styles.pad}>
          <View style={styles.sectionRow}>
            <Heading size={26} style={{ flex: 1 }}>Latest incidents</Heading>
            {open.length > shown.length ? (
              <Pressable onPress={() => router.replace("/(police)/incidents")} style={styles.link} accessibilityRole="button">
                <Text style={[styles.linkText, { color: colors.accent }]}>All {incidents.length}</Text>
              </Pressable>
            ) : null}
          </View>

          {!shown.length ? (
            <ListState loading={loading} error={error} empty="No open incidents right now." onRetry={refresh} />
          ) : (
            shown.map((i, n) => <IncidentStop key={i.id} incident={i} from={user?.officerLocation} last={n === shown.length - 1} />)
          )}
        </View>
      </ScrollView>
    </PoliceShell>
  );
}

const styles = StyleSheet.create({
  container: { paddingBottom: 32 },
  pad: { paddingHorizontal: 20 },
  profile: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  sos: { minHeight: 68 },
  sectionRow: { flexDirection: "row", alignItems: "center", marginTop: 22, marginBottom: 12, minHeight: 44 },
  link: { minHeight: 44, justifyContent: "center" },
  linkText: { fontSize: 16, fontWeight: "700" },
});
