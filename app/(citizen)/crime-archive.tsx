import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Linking,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Icon } from "../../src/components/common/Icon";
import { StatusBar } from "expo-status-bar";
import { fetchArchive, type ArchiveIncident } from "../../src/auth/api";
import { CitizenShell } from "../../src/components/citizen/CitizenShell";
import { ScreenBackButton } from "../../src/components/common/ScreenBackButton";

const sentence = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");

const GROUPS: Record<string, string> = {
  JAS: "JAS",
  ISWAP: "ISWAP",
  BOKO_HARAM_UNSPECIFIED: "Boko Haram",
  BANDITS: "bandits",
  OTHER_ARMED_GROUP: "another armed group",
};

const BASIS: Record<string, string> = {
  CLAIMED: "Claimed by",
  SUSPECTED: "Suspected:",
  DISPUTED: "Disputed. Blamed on",
};

function formatDate(i: ArchiveIncident) {
  const part = (iso: string, day: boolean) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
      day: day ? "numeric" : undefined,
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
  if (i.datePrecision === "MONTH") return `${part(i.startDate, false)} (exact day not known)`;
  if (i.datePrecision === "RANGE") return `${part(i.startDate, true)} to ${part(i.endDate, true)}`;
  return part(i.startDate, true);
}

function figure(name: string, min: number | null, max: number | null) {
  if (min === null || max === null) return null;
  return `${name}: ${min === max ? min : `${min} to ${max}`}`;
}

function Incident({ item }: { item: ArchiveIncident }) {
  const figures = [
    figure("Killed", item.deathsMin, item.deathsMax),
    figure("Injured", item.injuredMin, item.injuredMax),
    figure("Abducted", item.abductedMin, item.abductedMax),
  ].filter(Boolean);
  const group = GROUPS[item.perpetrator];
  return (
    <View style={styles.card}>
      <Text style={styles.date}>{formatDate(item)}</Text>
      <Text style={styles.place}>{[item.place, item.lga, item.state].filter(Boolean).join(", ")}</Text>
      <Text style={styles.body}>{item.summary}</Text>
      {figures.length > 0 && <Text style={styles.figures}>{figures.join("  ·  ")}</Text>}
      <Text style={styles.meta}>
        {sentence(item.eventType)}.{" "}
        {group ? `${BASIS[item.attributionBasis] ?? "Blamed on"} ${group}.` : "No group identified."}
      </Text>
      {item.note && <Text style={styles.meta}>{item.note}</Text>}
      {item.sources.map((s) => (
        <TouchableOpacity key={s.url} accessibilityRole="link" onPress={() => Linking.openURL(s.url)}>
          <Text style={styles.link}>Source: {s.publisher}</Text>
        </TouchableOpacity>
      ))}
      {item.reviewStatus === "UNREVIEWED" && (
        <Text style={styles.meta}>Not yet checked by a person against its source.</Text>
      )}
    </View>
  );
}

export default function CrimeArchiveScreen() {
  const [items, setItems] = useState<ArchiveIncident[]>([]);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (next: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchArchive(next);
      setItems((old) => (next === 1 ? res.incidents : [...old, ...res.incidents]));
      setPage(next);
      setPages(res.totalPages);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the archive");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(1);
  }, [load]);

  return (
    <CitizenShell>
      <StatusBar style="dark" />
      <FlatList
        style={styles.scroll}
        contentContainerStyle={styles.container}
        data={items}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => <Incident item={item} />}
        refreshControl={<RefreshControl refreshing={loading && page > 0} onRefresh={() => load(1)} />}
        onEndReached={() => {
          if (!loading && !error && page > 0 && page < pages) load(page + 1);
        }}
        ListHeaderComponent={
          <>
            <View style={styles.topBar}>
              <ScreenBackButton fallbackHref="/(citizen)/community" />
            </View>
            <View style={styles.titleRow}>
              <Icon name="library-outline" size={26} color="#0F766E" />
              <Text style={styles.title}>Crime Archive</Text>
            </View>
            <Text style={styles.subtitle}>
              Past incidents from news reports and public statements. These are not live reports.
            </Text>
            <View style={styles.notice}>
              <Text style={styles.noticeText}>
                The archive is incomplete. A place with no records is not a place where nothing happened.
              </Text>
            </View>
          </>
        }
        ListEmptyComponent={
          loading || error ? null : <Text style={styles.body}>There are no archive records yet.</Text>
        }
        ListFooterComponent={
          error ? (
            <TouchableOpacity onPress={() => load(page + 1)} accessibilityRole="button">
              <Text style={styles.link}>{error}. Tap to try again.</Text>
            </TouchableOpacity>
          ) : loading ? (
            <ActivityIndicator color="#0F766E" />
          ) : null
        }
      />
    </CitizenShell>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: "#F8FAFF" },
  container: { paddingHorizontal: 20, paddingBottom: 32 },
  topBar: { marginTop: 8, marginBottom: 8 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontSize: 24, fontWeight: "800", color: "#0F172A" },
  subtitle: { fontSize: 14, color: "#64748B", marginTop: 4, marginBottom: 16, lineHeight: 20 },
  notice: {
    backgroundColor: "#F0FDFA",
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#99F6E4",
  },
  noticeText: { fontSize: 13, color: "#0F766E", lineHeight: 19 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 16,
    marginBottom: 12,
    gap: 6,
  },
  date: { fontSize: 13, color: "#475569" },
  place: { fontSize: 16, fontWeight: "700", color: "#0F172A" },
  body: { fontSize: 14, color: "#0F172A", lineHeight: 20 },
  figures: { fontSize: 14, fontWeight: "600", color: "#0F172A" },
  meta: { fontSize: 13, color: "#64748B", lineHeight: 18 },
  link: { fontSize: 14, color: "#095497", textDecorationLine: "underline", paddingVertical: 4 },
});
