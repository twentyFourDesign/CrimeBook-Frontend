import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import type { PoliceIncidentForMap } from "../../auth/types";
import { crimeIcon } from "../../constants/crimeIcons";
import { distanceKm, timeAgo } from "../../constants/geo";
import { crimeLabel, statusColor, statusLabel } from "../../constants/labels";
import { useTheme } from "../../theme/ThemeContext";
import { Icon, type IconName } from "../common/Icon";
import { LineStop } from "../common/Line";
import { Text } from "../common/Text";

function confidence(score?: number | null) {
  if (score == null) return null;
  return score >= 70 ? "High confidence" : score >= 40 ? "Medium confidence" : "Low confidence";
}

type Props = {
  incident: PoliceIncidentForMap;
  from?: { latitude: number | null; longitude: number | null } | null;
  last?: boolean;
  /** Adds votes, comments and confidence */
  full?: boolean;
};

export function IncidentStop({ incident: i, from, last, full }: Props) {
  const router = useRouter();
  const { colors } = useTheme();
  const km = distanceKm(from, i);
  const conf = confidence(i.credibilityScore);
  return (
    <LineStop
      icon={crimeIcon(i.crimeCategory)}
      title={crimeLabel(i)}
      place={i.locationLabel || i.locationAddress || "Location unknown"}
      note={statusLabel(i.status)}
      noteColor={statusColor(i.status, colors)}
      aside={km != null ? `${km.toFixed(1)} km` : timeAgo(i.createdAt)}
      last={last}
      onPress={() => router.push({ pathname: "/(police)/incident-report", params: { id: i.id } })}
    >
      {full ? (
        <View style={styles.meta}>
          {km != null ? <Text style={[styles.metaText, { color: colors.textSecondary }]}>{timeAgo(i.createdAt)}</Text> : null}
          {conf ? <Text style={[styles.metaText, { color: colors.textSecondary }]}>{conf}</Text> : null}
          <View style={styles.counts}>
            <Count icon="thumbs-up-outline" n={i.upvoteCount} label="confirmed it" />
            <Count icon="thumbs-down-outline" n={i.downvoteCount} label="disputed it" />
            <Count icon="chatbubble-outline" n={i.commentCount} label="comments" />
          </View>
        </View>
      ) : null}
    </LineStop>
  );
}

function Count({ icon, n, label }: { icon: IconName; n: number; label: string }) {
  const { colors } = useTheme();
  if (!n) return null;
  return (
    <View style={styles.count} accessible accessibilityLabel={`${n} ${label}`}>
      <Icon name={icon} size={15} color={colors.textSecondary} />
      <Text style={[styles.metaText, { color: colors.textSecondary }]}>{n}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  meta: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 14, rowGap: 2, marginTop: 2 },
  metaText: { fontSize: 15, lineHeight: 21 },
  counts: { flexDirection: "row", gap: 14 },
  count: { flexDirection: "row", alignItems: "center", gap: 5 },
});
