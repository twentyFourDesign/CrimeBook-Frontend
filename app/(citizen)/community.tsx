import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { ArchivePreview } from "../../src/components/community/ArchivePreview";
import { LinkRow } from "../../src/components/common/LinkRow";
import { ScreenTitle } from "../../src/components/common/ScreenTitle";
import { Slab } from "../../src/components/common/Slab";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { CitizenShell } from "../../src/components/citizen/CitizenShell";
import { useReportDraft } from "../../src/report/ReportDraftContext";
import { fetchCitizenAppeals, fetchCommunityGroups, fetchOpenPilots } from "../../src/auth/api";
import { useAppDataCache } from "../../src/cache/AppDataCacheContext";
import { useCachedData } from "../../src/hooks/useCachedData";
import { useFeedSegment } from "../../src/hooks/useFeedSegment";
import { useTheme } from "../../src/theme/ThemeContext";

const LINKS = [
  { id: "live", title: "Live incidents", detail: "Open reports from the community", icon: "pulse", route: "/(citizen)/live-incidents" },
  { id: "verified", title: "Verified by police", detail: "Reports officers have confirmed", icon: "shield-checkmark", route: "/(citizen)/police-verified" },
  { id: "appeals", title: "Police appeals", detail: "Cases that need your help", icon: "megaphone", route: "/(citizen)/police-appeals" },
  { id: "communities", title: "Neighbourhood groups", detail: "Talk to people who live near you", icon: "people", route: "/(citizen)/communities" },
] as const;

export default function CommunityHub() {
  const { isDark } = useTheme();
  const router = useRouter();
  const { resetDraft } = useReportDraft();
  const { setCommunityGroups, setPublicAppeals } = useAppDataCache();

  const [pilotOpen, setPilotOpen] = useState(false);
  useEffect(() => {
    fetchOpenPilots()
      .then((r) => setPilotOpen(r.pilots.length > 0))
      .catch(() => setPilotOpen(false));
  }, []);

  const { data: liveReports } = useFeedSegment("live");
  const { data: verifiedReports } = useFeedSegment("verified");
  const { data: groups } = useCachedData(
    "communityGroups",
    async () => {
      const res = await fetchCommunityGroups();
      return res.groups ?? [];
    },
    setCommunityGroups
  );
  const { data: appeals } = useCachedData(
    "publicAppeals",
    async () => {
      const res = await fetchCitizenAppeals();
      return res.appeals ?? [];
    },
    setPublicAppeals
  );

  const counts: Record<string, number> = {
    communities: groups?.length ?? 0,
    live: liveReports?.length ?? 0,
    verified: verifiedReports?.length ?? 0,
    appeals: appeals?.length ?? 0,
  };

  return (
    <CitizenShell>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.pad}>
          <ScreenTitle title="Around you" />
        </View>
        <Slab
          label="Report a crime"
          icon="add"
          onPress={() => {
            resetDraft();
            router.push("/(citizen)/report-step1");
          }}
          style={{ minHeight: 68, marginBottom: 16 }}
        />
        <View style={styles.pad}>
          {LINKS.map((l) => (
            <LinkRow
              key={l.id}
              icon={l.icon}
              title={l.title}
              detail={l.detail}
              count={counts[l.id]}
              onPress={() => router.push(l.route)}
            />
          ))}
          <LinkRow
            icon="library"
            title="Past incidents"
            detail="From 2010, each with links to its sources"
            onPress={() => router.push("/(citizen)/crime-archive")}
          />
          {pilotOpen ? (
            <LinkRow
              icon="document-text"
              title="Research reporting pilot"
              detail="Report an incident anonymously for a study"
              onPress={() => router.push("/research-pilot")}
            />
          ) : null}
          <ArchivePreview />
        </View>
      </ScrollView>
    </CitizenShell>
  );
}

const styles = StyleSheet.create({
  container: { paddingBottom: 32 },
  pad: { paddingHorizontal: 20 },
});
