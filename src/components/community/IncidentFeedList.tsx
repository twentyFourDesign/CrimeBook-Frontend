import { StyleSheet, TouchableOpacity, View } from "react-native";
import { Text } from "../common/Text";
import { Icon } from "../common/Icon";
import { crimeIcon } from "../../constants/crimeIcons";
import { useRouter } from "expo-router";
import type { FeedReportItem, VoteType } from "../../auth/types";
import { getCategoryLabel, getConfirmations } from "./feed-helpers";
import { PLACEHOLDER_SMALL } from "./SourceImage";
import { LineStop } from "../common/Line";
import { ListState } from "../common/ScreenTitle";
import { useTheme } from "../../theme/ThemeContext";

type Props = {
  reports: FeedReportItem[];
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
  showVerifiedBadge?: boolean;
  onVote?: (reportId: string, voteType: VoteType) => void;
};

export function IncidentFeedList({
  reports,
  loading,
  error,
  emptyMessage = "Nothing here yet.",
  showVerifiedBadge = false,
  onVote,
}: Props) {
  const router = useRouter();

  const { colors } = useTheme();

  if (loading || error || !reports.length) return <ListState loading={loading} error={error} empty={emptyMessage} />;

  return (
    <>
      {reports.map((r, i) => (
        <LineStop
          key={r.id}
          icon={crimeIcon(r.crimeCategory)}
          title={getCategoryLabel(r)}
          place={r.locationLabel || r.locationAddress || "Location not shared"}
          note={showVerifiedBadge || r.isPoliceVerified ? "Verified by police" : getConfirmations(r)}
          noteColor={showVerifiedBadge || r.isPoliceVerified ? colors.success : undefined}
          aside={new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
          picture={PLACEHOLDER_SMALL}
          last={i === reports.length - 1}
          onPress={() => router.push(`/(citizen)/community-report/${r.id}`)}
        >
          {onVote ? (
            <View style={styles.actions}>
              <Vote icon="thumbs-up" n={r.upvoteCount} on={r.myVote === "UPVOTE"} label="I agree" onPress={() => onVote(r.id, "UPVOTE")} />
              <Vote icon="thumbs-down" n={r.downvoteCount} on={r.myVote === "DOWNVOTE"} label="I disagree" onPress={() => onVote(r.id, "DOWNVOTE")} />
              <Vote icon="chatbubble" n={r.commentCount} on={false} label="Comments" onPress={() => router.push(`/(citizen)/community-report/${r.id}`)} />
            </View>
          ) : null}
        </LineStop>
      ))}
    </>
  );
}

function Vote({ icon, n, on, label, onPress }: { icon: "thumbs-up" | "thumbs-down" | "chatbubble"; n: number; on: boolean; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  const color = on ? colors.onFill : colors.text;
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[styles.vote, { backgroundColor: on ? colors.fill : colors.surfaceFaint }]}
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${n}`}
      accessibilityState={{ selected: on }}
    >
      <Icon name={on ? icon : `${icon}-outline`} size={20} color={color} />
      <Text style={{ fontSize: 16, fontWeight: "600", color }}>{n}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", gap: 8, marginTop: 8 },
  vote: { minHeight: 44, minWidth: 64, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
});
