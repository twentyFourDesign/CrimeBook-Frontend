import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, ScrollView } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { resolvePoliceSos, fetchPoliceActiveSos } from "../../src/auth/api";
import type { PoliceSosActiveItem } from "../../src/auth/types";
import { TextLink } from "../../src/components/common/Field";
import { ListState, ScreenTitle } from "../../src/components/common/ScreenTitle";
import { PoliceShell } from "../../src/components/police/PoliceShell";
import { SosEntry } from "../../src/components/police/SosEntry";

const POLL_INTERVAL_MS = 5000;

export default function PoliceSosActiveScreen() {
  const router = useRouter();
  const [alerts, setAlerts] = useState<PoliceSosActiveItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resolving, setResolving] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async (initial = false) => {
    if (initial) setLoading(true);
    setError(null);
    try {
      const { alerts: list } = await fetchPoliceActiveSos();
      setAlerts(list);
    } catch (e) {
      if (initial) setError(e instanceof Error ? e.message : "Could not load SOS list");
    } finally {
      if (initial) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(true);
    pollRef.current = setInterval(() => load(false), POLL_INTERVAL_MS);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [load]);

  const onResolve = async (id: string) => {
    setResolving(id);
    try {
      await resolvePoliceSos(id);
      await load(false);
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Could not resolve");
    } finally {
      setResolving(null);
    }
  };

  // People who used their duress code come first.
  const ordered = [...alerts].sort((a, b) => Number(b.isDuressActive) - Number(a.isDuressActive));

  return (
    <PoliceShell>
      <StatusBar style="auto" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        <ScreenTitle title="People who need help" back="/(police)/home" />
        {loading || error || alerts.length === 0 ? (
          <ListState loading={loading} error={error} empty="Nobody is asking for help right now." onRetry={() => load(true)} />
        ) : null}
        {ordered.map((a) => (
          <SosEntry key={a.id} alert={a} onResolve={() => onResolve(a.id)} resolving={resolving === a.id} />
        ))}
        <TextLink label="Past SOS recordings" onPress={() => router.push("/(police)/sos-recordings")} />
      </ScrollView>
    </PoliceShell>
  );
}
