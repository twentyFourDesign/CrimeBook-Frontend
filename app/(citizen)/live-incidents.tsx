import { useCallback } from "react";
import { RefreshControl, ScrollView } from "react-native";
import { StatusBar } from "expo-status-bar";
import { CitizenShell } from "../../src/components/citizen/CitizenShell";
import { IncidentFeedList } from "../../src/components/community/IncidentFeedList";
import { submitReportVote } from "../../src/auth/api";
import type { FeedReportItem, VoteType } from "../../src/auth/types";
import { useFeedSegment } from "../../src/hooks/useFeedSegment";
import { ScreenTitle } from "../../src/components/common/ScreenTitle";
import { themed } from "../../src/theme/themed";

export default function LiveIncidentsScreen() {
  const styles = useStyles();
  const {
    data: reports,
    loading,
    revalidating,
    error,
    refresh,
    setData,
  } = useFeedSegment("live");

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
        <ScreenTitle title="Live incidents" subtitle="Open reports from people around you." back="/(citizen)/community" />

        <IncidentFeedList
          reports={(reports ?? []) as FeedReportItem[]}
          loading={loading}
          error={error}
          emptyMessage="Nothing reported right now."
          onVote={handleVote}
        />
      </ScrollView>
    </CitizenShell>
  );
}

const useStyles = themed((ui) => ({
  scroll: { flex: 1 },
  container: { paddingHorizontal: 20, paddingBottom: 32 },
}));
