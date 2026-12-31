import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Icon } from "../../src/components/common/Icon";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams, useRouter } from "expo-router";
import { fetchArchive, type ArchiveIncident } from "../../src/auth/api";
import { CitizenShell } from "../../src/components/citizen/CitizenShell";
import { ScreenBackButton } from "../../src/components/common/ScreenBackButton";
import { formatDate } from "../../src/components/community/archive-helpers";

function ArchiveCard({ item }: { item: ArchiveIncident }) {
  const router = useRouter();
  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.8}
      accessibilityRole="button"
      onPress={() => router.push(`/(citizen)/archive-report/${item.id}`)}
    >
      <Text style={styles.credit}>{item.reportedBy}</Text>
      <Text style={styles.cardTitle}>{item.title}</Text>
      <Text style={styles.meta}>
        {formatDate(item)} · {item.state}
      </Text>
      <Text style={styles.body}>{item.summary}</Text>
      <Text style={styles.meta}>
        {[
          item.sources.length === 1 ? `Source: ${item.sources[0].publisher}` : `${item.sources.length} sources`,
          item.reviewStatus === "UNREVIEWED" ? "Not yet checked" : null,
        ]
          .filter(Boolean)
          .join(" · ")}
      </Text>
    </TouchableOpacity>
  );
}

export default function CrimeArchiveScreen() {
  const router = useRouter();
  const { state, lga } = useLocalSearchParams<{ state?: string; lga?: string }>();
  const [items, setItems] = useState<ArchiveIncident[]>([]);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (next: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchArchive(next, { state, lga });
      setItems((old) => (next === 1 ? res.incidents : [...old, ...res.incidents]));
      setPage(next);
      setPages(res.totalPages);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load the archive");
    } finally {
      setLoading(false);
    }
  }, [state, lga]);

  useEffect(() => {
    setItems([]);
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
        renderItem={({ item }) => <ArchiveCard item={item} />}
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
            {state && (
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => router.replace("/(citizen)/crime-archive")}
              >
                <Text style={styles.link}>
                  Showing {lga === "none" ? `${state}, local area not given` : [lga, state].filter(Boolean).join(", ")}. Show
                  all places
                </Text>
              </TouchableOpacity>
            )}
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
  credit: { fontSize: 12, fontWeight: "700", color: "#0F766E" },
  cardTitle: { fontSize: 16, fontWeight: "700", color: "#0F172A" },
  body: { fontSize: 14, color: "#0F172A", lineHeight: 20 },
  meta: { fontSize: 13, color: "#64748B", lineHeight: 18 },
  link: { fontSize: 14, color: "#095497", textDecorationLine: "underline", paddingVertical: 4 },
});
