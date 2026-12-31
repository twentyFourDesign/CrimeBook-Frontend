import { useCallback } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { Text } from "../../src/components/common/Text";
import { StatusBar } from "expo-status-bar";
import { CitizenShell } from "../../src/components/citizen/CitizenShell";
import { fetchCitizenAppeals } from "../../src/auth/api";
import { useAppDataCache } from "../../src/cache/AppDataCacheContext";
import { useCachedData } from "../../src/hooks/useCachedData";
import { ListState, ScreenTitle } from "../../src/components/common/ScreenTitle";
import { shortDate } from "../../src/constants/labels";
import { themed } from "../../src/theme/themed";
import { useTheme } from "../../src/theme/ThemeContext";
import { HEADING_FONT } from "../../src/theme/fonts";

export default function PoliceAppealsScreen() {
  const styles = useStyles();
  const { setPublicAppeals } = useAppDataCache();
  const {
    data: appeals,
    loading,
    revalidating,
    error,
    refresh,
  } = useCachedData(
    "publicAppeals",
    async () => {
      const res = await fetchCitizenAppeals();
      return res.appeals ?? [];
    },
    setPublicAppeals
  );

  const refreshAll = useCallback(() => refresh(), [refresh]);

  return (
    <CitizenShell>
      <StatusBar style="auto" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={revalidating} onRefresh={refreshAll} />}
      >
        <ScreenTitle title="Police appeals" subtitle="Officers are asking for your help." back="/(citizen)/community" />

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {loading ? (
          <ListState loading />
        ) : !appeals?.length ? (
          <Text style={styles.emptyText}>No appeals right now.</Text>
        ) : (
          appeals.map((a) => (
            <View key={a.id} style={styles.appealCard}>
              <Text style={styles.appealTitle}>{a.title}</Text>
              <Text style={styles.appealBody}>{a.description}</Text>
              <Text style={styles.appealMeta}>Case {a.caseNumber}, {shortDate(a.createdAt)}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </CitizenShell>
  );
}

const useStyles = themed((ui) => ({
  scroll: { flex: 1 },
  container: { paddingHorizontal: 20, paddingBottom: 32 },
  appealCard: { borderTopWidth: 1, borderTopColor: ui.border, paddingVertical: 18 },
  appealTitle: { fontSize: 24, lineHeight: 30, fontFamily: HEADING_FONT, color: ui.text },
  appealBody: { fontSize: 17, color: ui.text, lineHeight: 26, marginTop: 8 },
  appealMeta: { fontSize: 15, color: ui.textSecondary, marginTop: 10 },
  errorText: { fontSize: 15, color: ui.danger, marginBottom: 12 },
  emptyText: { fontSize: 17, color: ui.textSecondary },
}));
