import { useCallback } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { CitizenShell } from "../../src/components/citizen/CitizenShell";
import { IncidentFeedList } from "../../src/components/community/IncidentFeedList";
import { submitReportVote } from "../../src/auth/api";
import type { FeedReportItem, VoteType } from "../../src/auth/types";
import { useFeedSegment } from "../../src/hooks/useFeedSegment";
import { ScreenTitle } from "../../src/components/common/ScreenTitle";
import { LinkRow } from "../../src/components/common/LinkRow";
import { themed } from "../../src/theme/themed";
import { useTheme } from "../../src/theme/ThemeContext";

export default function PoliceVerifiedScreen() {
  const styles = useStyles();
  const router = useRouter();
  const {
    data: reports,
    loading,
    revalidating,
    error,
    refresh,
    setData,
  } = useFeedSegment("verified");

  const handleVote = async (reportId: string, voteType: VoteType) => {
    const report = (reports ?? []).find((r) => r.id === reportId);
    if (!report) return;

    const newVote = report.myVote === voteType ? null : voteType;
    const updated = (reports ?? []).map((r) => {
      if (r.id !== reportId) return r;
      let up = r.upvoteCount;
      let down = r.downvoteCount;
      if (r.myVote === "UPVOTE") up--;
      if (r.myVote === "DOWNVOTE") down--;
      if (newVote === "UPVOTE") up++;
      if (newVote === "DOWNVOTE") down++;
      return { ...r, upvoteCount: up, downvoteCount: down, myVote: newVote };
    });
    setData(updated);

    try {
      await submitReportVote(reportId, newVote);
    } catch {
      refresh();
    }
  };

  const refreshAll = useCallback(() => refresh(), [refresh]);

  return (
    <CitizenShell>
      <StatusBar style="auto" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={revalidating} onRefresh={refreshAll} />}
      >
        <ScreenTitle title="Verified by police" subtitle="Reports that officers have confirmed." back="/(citizen)/community" />

        <IncidentFeedList
          reports={(reports ?? []) as FeedReportItem[]}
          loading={loading}
          error={error}
          showVerifiedBadge
          emptyMessage="Nothing verified yet."
          onVote={handleVote}
        />
        <View style={{ marginTop: 20 }}>
          <LinkRow icon="library" title="Past incidents" detail="From 2010, each with links to its sources" onPress={() => router.push("/(citizen)/crime-archive")} />
        </View>
      </ScrollView>
    </CitizenShell>
  );
}

const useStyles = themed((ui) => ({
  scroll: { flex: 1 },
  container: { paddingHorizontal: 20, paddingBottom: 32 },
}));
