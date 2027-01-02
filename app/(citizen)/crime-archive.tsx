import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, RefreshControl, TouchableOpacity, View } from "react-native";
import { Text } from "../../src/components/common/Text";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams, useRouter } from "expo-router";
import { fetchArchive, type ArchiveIncident } from "../../src/auth/api";
import { CitizenShell } from "../../src/components/citizen/CitizenShell";
import { formatDate } from "../../src/components/community/archive-helpers";
import { picturedSource, SourceThumb } from "../../src/components/community/SourceImage";
import { ScreenTitle } from "../../src/components/common/ScreenTitle";
import { themed } from "../../src/theme/themed";
import { useTheme } from "../../src/theme/ThemeContext";

function ArchiveCard({ item }: { item: ArchiveIncident }) {
  const styles = useStyles();
  const router = useRouter();
  const pictured = picturedSource(item);
  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.8}
      accessibilityRole="button"
      onPress={() => router.push(`/(citizen)/archive-report/${item.id}`)}
    >
      <View style={styles.top}>
        <View style={styles.topText}>
          <Text style={styles.credit}>{item.reportedBy}</Text>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <Text style={styles.meta}>
            {formatDate(item)}, {item.state}
          </Text>
        </View>
        {pictured ? <SourceThumb source={pictured} /> : null}
      </View>
      <Text style={styles.body}>{item.summary}</Text>
      <Text style={styles.meta}>
        {[
          item.sources.length === 1 ? `Source: ${item.sources[0].publisher}` : `${item.sources.length} sources`,
          item.reviewStatus === "UNREVIEWED" ? "Not yet checked" : null,
        ]
          .filter(Boolean)
          .join(", ")}
      </Text>
    </TouchableOpacity>
  );
}

export default function CrimeArchiveScreen() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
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
      <StatusBar style="auto" />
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
            <ScreenTitle title="Past incidents" subtitle="From news reports and public statements. These are not live reports." back="/(citizen)/community" />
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
            <ActivityIndicator color={ui.accent} />
          ) : null
        }
      />
    </CitizenShell>
  );
}

const useStyles = themed((ui) => ({
  scroll: { flex: 1 },
  container: { paddingHorizontal: 20, paddingBottom: 32 },
  notice: { backgroundColor: ui.accentSoft, marginHorizontal: -20, paddingHorizontal: 20, paddingVertical: 14, marginBottom: 8 },
  noticeText: { fontSize: 16, color: ui.text, lineHeight: 23 },
  card: { borderBottomWidth: 1, borderBottomColor: ui.border, paddingVertical: 20, gap: 4 },
  top: { flexDirection: "row", gap: 14 },
  topText: { flex: 1, gap: 4 },
  credit: { fontSize: 15, fontWeight: "700", color: ui.accent },
  cardTitle: { fontSize: 24, lineHeight: 30, fontWeight: "700", color: ui.text },
  body: { fontSize: 17, color: ui.text, lineHeight: 26 },
  meta: { fontSize: 15, color: ui.textSecondary, lineHeight: 21 },
  link: { fontSize: 16, color: ui.accent, textDecorationLine: "underline", paddingVertical: 4 },
}));
