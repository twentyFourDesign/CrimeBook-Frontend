import { useCallback } from "react";
import { RefreshControl, ScrollView, TouchableOpacity, View } from "react-native";
import { Text } from "../../src/components/common/Text";
import { Icon } from "../../src/components/common/Icon";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { CitizenShell } from "../../src/components/citizen/CitizenShell";
import { fetchCommunityGroups } from "../../src/auth/api";
import { useAppDataCache } from "../../src/cache/AppDataCacheContext";
import { useCachedData } from "../../src/hooks/useCachedData";
import { ListState, ScreenTitle } from "../../src/components/common/ScreenTitle";
import { Slab } from "../../src/components/common/Slab";
import { themed } from "../../src/theme/themed";
import { useTheme } from "../../src/theme/ThemeContext";
import { HEADING_FONT } from "../../src/theme/fonts";

export default function CommunitiesScreen() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const router = useRouter();
  const { setCommunityGroups } = useAppDataCache();
  const {
    data: groups,
    loading,
    revalidating,
    error,
    refresh,
  } = useCachedData(
    "communityGroups",
    async () => {
      const res = await fetchCommunityGroups();
      return res.groups ?? [];
    },
    setCommunityGroups
  );

  const joined = (groups ?? []).filter((g) => g.isMember);
  const discover = (groups ?? []).filter((g) => !g.isMember);

  const refreshAll = useCallback(() => refresh(), [refresh]);

  return (
    <CitizenShell>
      <StatusBar style="auto" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={revalidating} onRefresh={refreshAll} />}
      >
        <ScreenTitle title="Neighbourhood groups" back="/(citizen)/community" />

        <Slab label="Start a group" icon="add" onPress={() => router.push("/(citizen)/create-group")} style={{ marginHorizontal: -20 }} />

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {loading ? (
          <ListState loading />
        ) : (
          <>
            {joined.length > 0 && (
              <>
                <Text style={styles.sectionTitle}>Your groups</Text>
                {joined.map((g) => (
                  <TouchableOpacity
                    key={g.id}
                    style={styles.groupCard}
                    onPress={() => router.push(`/(citizen)/group/${g.id}`)}
                  >
                    <View style={styles.groupIcon}>
                      <Text style={styles.groupIconText}>{g.name[0]}</Text>
                    </View>
                    <View style={styles.groupBody}>
                      <Text style={styles.groupTitle}>{g.name}</Text>
                      <Text style={styles.groupMeta}>{g.memberCount} members, covers {g.radiusKm} km</Text>
                    </View>
                    <Icon name="arrow-forward" size={22} color={ui.text} />
                  </TouchableOpacity>
                ))}
              </>
            )}

            <Text style={styles.sectionTitle}>Groups to join</Text>
            {discover.length === 0 ? (
              <Text style={styles.emptyText}>No other groups yet.</Text>
            ) : (
              discover.map((g) => (
                <TouchableOpacity
                  key={g.id}
                  style={styles.groupCard}
                  onPress={() => router.push(`/(citizen)/group/${g.id}`)}
                >
                  <View style={styles.groupIcon}>
                    <Text style={styles.groupIconText}>{g.name[0]}</Text>
                  </View>
                  <View style={styles.groupBody}>
                    <Text style={styles.groupTitle}>{g.name}</Text>
                    {g.description ? (
                      <Text style={styles.groupDesc} numberOfLines={2}>{g.description}</Text>
                    ) : null}
                    <Text style={styles.groupMeta}>{g.memberCount} members, covers {g.radiusKm} km</Text>
                  </View>
                  <Icon name="arrow-forward" size={22} color={ui.text} />
                </TouchableOpacity>
              ))
            )}
          </>
        )}
      </ScrollView>
    </CitizenShell>
  );
}

const useStyles = themed((ui) => ({
  scroll: { flex: 1 },
  container: { paddingHorizontal: 20, paddingBottom: 32 },
  sectionTitle: { fontSize: 26, lineHeight: 32, fontFamily: HEADING_FONT, color: ui.text, marginTop: 24, marginBottom: 14 },
  groupCard: { flexDirection: "row", alignItems: "center", borderTopWidth: 1, borderTopColor: ui.border, paddingVertical: 16, gap: 14 },
  groupIcon: { width: 48, height: 48, backgroundColor: ui.fillAlt, alignItems: "center", justifyContent: "center" },
  groupIconText: { fontSize: 24, fontWeight: "700", color: ui.onFill },
  groupBody: { flex: 1 },
  groupTitle: { fontSize: 18, lineHeight: 24, fontWeight: "700", color: ui.text },
  groupDesc: { fontSize: 16, lineHeight: 23, color: ui.textSecondary },
  groupMeta: { fontSize: 15, lineHeight: 22, color: ui.textSecondary },
  errorText: { fontSize: 16, color: ui.danger, marginTop: 16 },
  emptyText: { fontSize: 17, color: ui.textSecondary },
}));
