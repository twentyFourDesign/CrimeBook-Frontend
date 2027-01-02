import { useCallback, useState } from "react";
import { Alert, Pressable, RefreshControl, ScrollView, View } from "react-native";
import * as Location from "expo-location";
import { StatusBar } from "expo-status-bar";
import { useFocusEffect, useRouter } from "expo-router";
import {
  fetchSecurityReports,
  updateCitizenProfile,
  updateSecurityReports,
  type SecurityReportsPayload,
} from "../../src/auth/api";
import { useAppDataCache } from "../../src/cache/AppDataCacheContext";
import { CitizenShell } from "../../src/components/citizen/CitizenShell";
import { LinkRow } from "../../src/components/common/LinkRow";
import { Section, Setting } from "../../src/components/common/ProfileParts";
import { ListState, ScreenTitle } from "../../src/components/common/ScreenTitle";
import { Slab } from "../../src/components/common/Slab";
import { Text } from "../../src/components/common/Text";
import { themed } from "../../src/theme/themed";

const FREQUENCIES = [
  ["OFF", "Off"],
  ["DAILY", "Daily"],
  ["WEEKLY", "Weekly"],
  ["MONTHLY", "Monthly"],
] as const;

const WHEN = {
  OFF: "You are not getting reports.",
  DAILY: "Every morning, about the day before.",
  WEEKLY: "Every Monday morning, about the week before.",
  MONTHLY: "On the morning of the 1st, about the month before.",
};

const DISTANCES = [2, 5, 10, 20].map((km) => [km, `${km} km`] as const);

function Choice<T extends string | number>({ label, options, value, onChange, disabled }: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  const styles = useStyles();
  return (
    <View style={styles.choice} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map(([v, text]) => {
        const on = v === value;
        return (
          <Pressable
            key={v}
            onPress={() => (on ? undefined : onChange(v))}
            disabled={disabled}
            accessibilityRole="radio"
            accessibilityState={{ checked: on, disabled: !!disabled }}
            style={({ pressed }) => [styles.option, on && styles.optionOn, pressed && { opacity: 0.7 }]}
          >
            <Text style={[styles.optionText, on && styles.optionTextOn]}>{text}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function SecurityReportsScreen() {
  const styles = useStyles();
  const router = useRouter();
  const { setCitizenProfile } = useAppDataCache();
  const [data, setData] = useState<SecurityReportsPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await fetchSecurityReports());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your reports");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const save = async (change: Parameters<typeof updateSecurityReports>[0]) => {
    if (!data) return;
    const before = data;
    setSaving(true);
    setData({ ...data, settings: { ...data.settings, ...change } });
    try {
      setData(await updateSecurityReports(change));
    } catch (e) {
      setData(before);
      Alert.alert("Not saved", e instanceof Error ? e.message : "Try again.");
    } finally {
      setSaving(false);
    }
  };

  const useHere = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Location is off", "Allow location access, or set your home in Profile.");
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const res = await updateCitizenProfile({ homeLatitude: coords.latitude, homeLongitude: coords.longitude });
      setCitizenProfile(res.profile);
      await load();
    } catch (e) {
      Alert.alert("Not saved", e instanceof Error ? e.message : "Could not find where you are. Try again.");
    } finally {
      setLocating(false);
    }
  };

  const settings = data?.settings;
  const on = !!settings && settings.frequency !== "OFF";

  return (
    <CitizenShell>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
      >
        <ScreenTitle title="Security reports" subtitle="A summary of crimes reported on CrimeBook near your home." back="/(citizen)/profile" />

        {!data || error ? <ListState loading={!data && !error} error={error} onRetry={load} /> : null}

        {settings && !settings.hasHome ? (
          <>
            <Text style={styles.note}>
              To start, save your home location. It is never shown to the public, and CrimeBook does not follow where you go.
            </Text>
            <Slab label="I'm at home now, use this spot" icon="locate" onPress={useHere} busy={locating} style={{ marginBottom: 12 }} />
            <Slab label="Set it in Profile" icon="home" tone="quiet" onPress={() => router.push("/(citizen)/profile")} disabled={locating} />
          </>
        ) : null}

        {settings && (settings.hasHome || on) ? (
          <>
            <Text style={styles.label}>How often</Text>
            <Choice label="How often" options={FREQUENCIES} value={settings.frequency} onChange={(frequency) => save({ frequency })} disabled={saving} />
            <Text style={styles.detail}>{WHEN[settings.frequency]}</Text>

            {on ? (
              <>
                <Text style={styles.label}>Distance from home</Text>
                <Choice label="Distance from home" options={DISTANCES} value={settings.radiusKm} onChange={(radiusKm) => save({ radiusKm })} disabled={saving} />
                <Text style={styles.detail}>A new distance counts from your next report.</Text>
                <Setting
                  label="Email me too"
                  detail="Reports always come in the app"
                  value={settings.emailEnabled}
                  onChange={(emailEnabled) => save({ emailEnabled })}
                  disabled={saving}
                />
              </>
            ) : null}
          </>
        ) : null}

        {data?.reports.length ? (
          <Section title="Your reports">
            {data.reports.map((r) => (
              <LinkRow
                key={r.id}
                icon={r.isRead ? "mail-open" : "mail"}
                title={r.period}
                detail={`${r.isRead ? "" : "New. "}${r.summary.total === 0 ? "No crimes reported" : `${r.summary.total} reported`}`}
                onPress={() => router.push(`/(citizen)/security-report/${r.id}`)}
              />
            ))}
          </Section>
        ) : null}
      </ScrollView>
    </CitizenShell>
  );
}

const useStyles = themed((ui) => ({
  container: { paddingHorizontal: 20, paddingBottom: 40 },
  note: { fontSize: 17, lineHeight: 25, marginBottom: 20 },
  label: { fontSize: 17, lineHeight: 24, fontWeight: "700", marginBottom: 8 },
  choice: { flexDirection: "row", backgroundColor: ui.surfaceFaint },
  option: { flex: 1, minHeight: 52, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  optionOn: { backgroundColor: ui.fill },
  optionText: { fontSize: 16, fontWeight: "600", color: ui.text },
  optionTextOn: { color: ui.onFill },
  detail: { fontSize: 15, lineHeight: 21, color: ui.textSecondary, marginTop: 8, marginBottom: 20 },
}));
