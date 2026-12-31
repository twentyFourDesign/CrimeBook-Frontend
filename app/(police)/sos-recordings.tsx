import { useCallback, useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { fetchPoliceSosHistory } from "../../src/auth/api";
import type { PoliceSosRecordingItem } from "../../src/auth/types";
import { ListState, ScreenTitle } from "../../src/components/common/ScreenTitle";
import { Slab } from "../../src/components/common/Slab";
import { Heading, Text } from "../../src/components/common/Text";
import { AudioClip } from "../../src/components/police/AudioClip";
import { PoliceShell } from "../../src/components/police/PoliceShell";
import { openMap } from "../../src/components/police/openMap";
import { dateTime, sentenceCase } from "../../src/constants/labels";
import { useTheme } from "../../src/theme/ThemeContext";

export default function PoliceSosRecordingsScreen() {
  const { colors } = useTheme();
  const [alerts, setAlerts] = useState<PoliceSosRecordingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const { alerts } = await fetchPoliceSosHistory();
      setAlerts(alerts ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load recordings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <PoliceShell>
      <StatusBar style="auto" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        <ScreenTitle title="Past SOS recordings" back="/(police)/sos-active" />
        {loading || error || alerts.length === 0 ? (
          <ListState loading={loading} error={error} empty="No recordings yet." onRetry={load} />
        ) : null}
        {alerts.map((a) => {
          const at = a.latestLocation ?? a;
          const clips = [...(a.audioClipUrl ? [a.audioClipUrl] : []), ...a.liveMediaLinks];
          return (
            <View key={a.id} style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 18, paddingBottom: 24 }}>
              <Heading size={26}>{a.user.name}</Heading>
              <Text style={{ fontSize: 16, lineHeight: 24, color: colors.textSecondary, marginBottom: 12 }}>
                {sentenceCase(a.status)}, {dateTime(a.updatedAt)}
              </Text>
              {clips.length ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, marginBottom: 4 }}>
                  {clips.map((url, i) => (
                    <AudioClip key={`${a.id}-${i}`} url={url} label={`Clip ${i + 1}`} />
                  ))}
                </View>
              ) : null}
              <Slab label="Show where they were" icon="location" tone="quiet" onPress={() => openMap(at.latitude, at.longitude)} />
            </View>
          );
        })}
      </ScrollView>
    </PoliceShell>
  );
}
