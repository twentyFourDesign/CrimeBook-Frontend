import { useEffect, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { Text } from "../common/Text";
import { usePathname, useRouter } from "expo-router";
import { Icon } from "../common/Icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fetchPoliceActiveSos } from "../../auth/api";
import type { PoliceSosActiveItem } from "../../auth/types";
import { themed } from "../../theme/themed";
import { useTheme } from "../../theme/ThemeContext";

const POLL_MS = 3000;

function getPrimaryAlert(alerts: PoliceSosActiveItem[]) {
  if (alerts.length === 0) return null;
  const sorted = [...alerts].sort((a, b) => {
    if (a.isDuressActive !== b.isDuressActive) return a.isDuressActive ? -1 : 1;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
  return sorted[0];
}

export function SosWatcherOverlay() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const [alerts, setAlerts] = useState<PoliceSosActiveItem[]>([]);
  const [ignoredAlertIds, setIgnoredAlertIds] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;

    const load = async () => {
      try {
        const { alerts: list } = await fetchPoliceActiveSos();
        if (!alive) return;
        setAlerts(list);
      } catch {
        // Ignore transient polling failures; next poll will retry.
      }
    };

    load();
    const timer = setInterval(load, POLL_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  const primary = useMemo(() => getPrimaryAlert(alerts), [alerts]);

  useEffect(() => {
    if (!primary) {
      if (ignoredAlertIds.length > 0) {
        setIgnoredAlertIds([]);
      }
      return;
    }
    if (ignoredAlertIds.length === 0) return;
    const hasNewAlert = alerts.some((a) => !ignoredAlertIds.includes(a.id));
    if (hasNewAlert) {
      // New SOS appeared after ignore -> show overlay again.
      setIgnoredAlertIds([]);
    }
  }, [alerts, ignoredAlertIds, primary]);

  const visiblePrimary = useMemo(() => {
    if (!primary) return null;
    if (ignoredAlertIds.length === 0) return primary;
    const remaining = alerts.filter((a) => !ignoredAlertIds.includes(a.id));
    return remaining[0] ?? null;
  }, [alerts, ignoredAlertIds, primary]);

  // The SOS screens already show this in full.
  if (!visiblePrimary || pathname.includes("sos-")) return null;

  const others = alerts.length - 1;
  const open = () =>
    alerts.length > 1
      ? router.push("/(police)/sos-active")
      : router.push({ pathname: "/(police)/sos-alert/[id]", params: { id: visiblePrimary.id } });

  return (
    <View style={[styles.bar, { paddingTop: insets.top + 14 }]} accessibilityLiveRegion="assertive">
      <View style={styles.row}>
        <Icon name="siren" size={34} color={ui.onFill} />
        <View style={{ flex: 1 }}>
          <Text style={styles.kind}>{visiblePrimary.isDuressActive ? "Duress code used" : "SOS"}</Text>
          <Text style={styles.name}>{visiblePrimary.user.name}</Text>
          <Text style={styles.meta}>
            {visiblePrimary.user.phone ?? "No phone number"}
            {others > 0 ? `, and ${others} more` : ""}
          </Text>
        </View>
      </View>
      <View style={styles.actions}>
        <Pressable onPress={open} style={styles.open} accessibilityRole="button">
          <Text style={styles.openText}>See where they are</Text>
          <Icon name="arrow-forward" size={24} color={ui.sos} />
        </Pressable>
        <Pressable onPress={() => setIgnoredAlertIds(alerts.map((a) => a.id))} style={styles.hide} accessibilityRole="button">
          <Text style={styles.hideText}>Hide</Text>
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = themed((ui) => ({
  bar: { backgroundColor: ui.sos },
  row: { flexDirection: "row", gap: 16, paddingHorizontal: 20, paddingBottom: 14 },
  kind: { fontSize: 16, lineHeight: 22, fontWeight: "700", color: ui.onFill },
  name: { fontSize: 26, lineHeight: 32, fontWeight: "700", color: ui.onFill },
  meta: { fontSize: 17, lineHeight: 24, color: ui.onFill },
  actions: { flexDirection: "row", gap: 4, paddingHorizontal: 4, paddingBottom: 4 },
  open: { flex: 1, minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, backgroundColor: "#FFFFFF", paddingHorizontal: 16 },
  openText: { fontSize: 18, fontWeight: "700", color: ui.sos },
  hide: { minHeight: 56, minWidth: 84, alignItems: "center", justifyContent: "center" },
  hideText: { fontSize: 18, fontWeight: "700", color: ui.onFill },
}));
