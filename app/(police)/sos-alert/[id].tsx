import { useCallback, useEffect, useMemo, useState } from "react";
import { ScrollView } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams, useRouter } from "expo-router";
import { fetchPoliceActiveSos } from "../../../src/auth/api";
import type { PoliceSosActiveItem } from "../../../src/auth/types";
import { TextLink } from "../../../src/components/common/Field";
import { ScreenBackButton } from "../../../src/components/common/ScreenBackButton";
import { ListState } from "../../../src/components/common/ScreenTitle";
import { PoliceShell } from "../../../src/components/police/PoliceShell";
import { SosEntry } from "../../../src/components/police/SosEntry";

export default function PoliceSosAlertDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === "string" ? params.id : "";

  const [alerts, setAlerts] = useState<PoliceSosActiveItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await fetchPoliceActiveSos();
      setAlerts(res.alerts ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load SOS details");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const alert = useMemo(() => alerts.find((a) => a.id === id) ?? null, [alerts, id]);

  return (
    <PoliceShell>
      <StatusBar style="auto" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        <ScreenBackButton fallbackHref="/(police)/sos-active" />
        {alert ? (
          <SosEntry alert={alert} />
        ) : (
          <ListState loading={loading} error={error} empty="This SOS has ended." onRetry={load} />
        )}
        <TextLink label="Everyone who needs help" onPress={() => router.replace("/(police)/sos-active")} />
      </ScrollView>
    </PoliceShell>
  );
}
