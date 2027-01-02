import React from "react";
import { Image, Pressable, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { Icon, type IconName } from "./Icon";
import { Text } from "./Text";
import { useTheme } from "../../theme/ThemeContext";
import { statusLabel } from "../../constants/labels";

export type Stage = { label: string; detail?: string; done: boolean; current?: boolean };

/** A report's progress as stops along a line. */
export function ProgressLine({ stages }: { stages: Stage[] }) {
  const { colors } = useTheme();
  return (
    <View>
      {stages.map((s, i) => {
        const next = stages[i + 1];
        return (
          <View
            key={s.label}
            style={styles.stage}
            accessible
            accessibilityLabel={`${s.label}${s.detail ? `, ${s.detail}` : ""}, ${s.current ? "current" : s.done ? "done" : "not yet"}`}
          >
            {next ? (
              <View style={[styles.rail, { backgroundColor: next.done ? colors.line : colors.border }]} />
            ) : null}
            <View
              style={[
                styles.stop,
                { borderColor: s.done ? colors.line : colors.borderStrong, backgroundColor: s.done ? colors.line : colors.bg },
              ]}
            />
            <Text
              style={[
                styles.stageLabel,
                { color: s.done ? colors.text : colors.textSecondary, fontWeight: s.current ? "700" : "500" },
              ]}
            >
              {s.label}
            </Text>
            {s.detail ? <Text style={{ fontSize: 15, color: colors.textSecondary }}>{s.detail}</Text> : null}
          </View>
        );
      })}
    </View>
  );
}

type StageSource = {
  status: string;
  createdAt: string;
  isPoliceVerified?: boolean;
  statusHistory?: { toStatus: string; createdAt: string }[];
};

function when(iso?: string) {
  if (!iso) return undefined;
  const d = new Date(iso);
  return `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
}

/** Only shows a past stage as done when the report's own data says it happened. */
export function reportStages(r: StageSource): Stage[] {
  const at = (...to: string[]) => r.statusHistory?.find((h) => to.includes(h.toStatus))?.createdAt;
  const sent: Stage = { label: "Sent", detail: when(r.createdAt), done: true, current: r.status === "SUBMITTED" };
  if (r.status === "REJECTED") {
    return [sent, { label: "Rejected", detail: when(at("REJECTED")), done: true, current: true }];
  }
  const resolved = r.status === "RESOLVED" || r.status === "POLICE_RESOLVED";
  const order = ["SUBMITTED", "COMMUNITY_CONFIRMED", "POLICE_VERIFIED", "UNDER_INVESTIGATION"];
  const rank = resolved ? 9 : Math.max(order.indexOf(r.status), 0);
  const stage = (status: string, i: number, known: boolean): Stage | null => {
    const time = at(status);
    const done = r.status === status || known || !!time;
    if (!done && rank > i) return null;
    return { label: statusLabel(status), detail: when(time), done, current: r.status === status };
  };
  return [
    sent,
    stage("COMMUNITY_CONFIRMED", 1, false),
    stage("POLICE_VERIFIED", 2, !!r.isPoliceVerified),
    stage("UNDER_INVESTIGATION", 3, false),
    { label: "Resolved", detail: when(at("RESOLVED", "POLICE_RESOLVED")), done: resolved, current: resolved },
  ].filter((s): s is Stage => s !== null);
}

type StopProps = {
  icon: IconName;
  title: string;
  place: string;
  note?: string;
  noteColor?: string;
  aside?: string;
  last?: boolean;
  /** Small picture on the right, with the aside below it */
  picture?: ImageSourcePropType;
  onPress?: () => void;
  children?: React.ReactNode;
};

/** One incident on a list, joined to the next by the line. */
export function LineStop({ icon, title, place, note, noteColor, aside, last, picture, onPress, children }: StopProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      style={({ pressed }) => [styles.lineStop, pressed && { opacity: 0.6 }]}
    >
      {last ? null : <View style={[styles.stopRail, { backgroundColor: colors.line }]} />}
      <View style={[styles.disc, { backgroundColor: colors.line }]}>
        <Icon name={icon} size={25} color={colors.onLine} />
      </View>
      <View style={styles.stopBody}>
        <View style={styles.stopTop}>
          <Text style={styles.stopTitle} numberOfLines={2}>{title}</Text>
          {aside && !picture ? <Text style={[styles.aside, { color: colors.textSecondary }]}>{aside}</Text> : null}
        </View>
        <Text style={{ fontSize: 15, lineHeight: 21, color: colors.textSecondary }} numberOfLines={1}>{place}</Text>
        {note ? <Text style={{ fontSize: 15, lineHeight: 21, fontWeight: "500", color: noteColor ?? colors.text }}>{note}</Text> : null}
        {children}
      </View>
      {picture ? (
        <View style={styles.pictureCol}>
          <Image source={picture} style={styles.picture} resizeMode="cover" accessible={false} />
          {aside ? <Text style={[styles.aside, { color: colors.textSecondary }]}>{aside}</Text> : null}
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stage: { flexDirection: "row", alignItems: "flex-start", gap: 14, minHeight: 36 },
  rail: { position: "absolute", left: 8, top: 14, bottom: -6, width: 4 },
  stop: { width: 20, height: 20, borderRadius: 10, borderWidth: 4, marginTop: 2 },
  stageLabel: { flex: 1, fontSize: 17, lineHeight: 24 },
  lineStop: { flexDirection: "row", gap: 14, minHeight: 80 },
  stopRail: { position: "absolute", left: 20, top: 40, bottom: 0, width: 4 },
  disc: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  stopBody: { flex: 1, paddingBottom: 18 },
  stopTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  stopTitle: { flex: 1, fontSize: 18, lineHeight: 24, fontWeight: "700" },
  pictureCol: { alignItems: "flex-end", gap: 2, paddingBottom: 18 },
  picture: { width: 88, height: 66 },
  aside: { fontSize: 15, lineHeight: 24 },
});
