import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Section } from "../src/components/common/ProfileParts";
import { ScreenTitle } from "../src/components/common/ScreenTitle";
import { Heading, Text } from "../src/components/common/Text";
import { sentenceCase } from "../src/constants/labels";
import React, { useEffect, useState } from "react";
import { LoadingState } from "../src/components/common/LoadingState";
import { Icon } from "../src/components/common/Icon";
import { StatusBar } from "expo-status-bar";
import { useTheme } from "../src/theme/ThemeContext";
import { useAuth } from "../src/auth/AuthContext";
import { fetchAchievements } from "../src/auth/api";
import { CitizenShell } from "../src/components/citizen/CitizenShell";
import { PoliceShell } from "../src/components/police/PoliceShell";

export default function AchievementVaultScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    try {
      const res = await fetchAchievements();
      setData(res);
    } catch (err) {
      console.error("Failed to load achievements", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  if (loading) {
    return <LoadingState fullScreen message="Loading achievements…" />;
  }

  const Shell = user?.role?.includes("POLICE") ? PoliceShell : CitizenShell;

  const back = user?.role?.includes("POLICE") ? "/(police)/profile" : "/(citizen)/profile";

  return (
    <Shell>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />}
      >
        <ScreenTitle title="Points and badges" back={back} />
        <View style={[styles.totals, { backgroundColor: colors.fill }]}>
          <View style={{ flex: 1 }}>
            <Heading size={52} style={{ color: colors.onFill }}>{data?.reputationPoints ?? 0}</Heading>
            <Text style={[styles.totalLabel, { color: colors.onFill }]}>points</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Heading size={52} style={{ color: colors.onFill }}>{data?.trustScore ?? 0}</Heading>
            <Text style={[styles.totalLabel, { color: colors.onFill }]}>trust score out of 100</Text>
          </View>
        </View>

        <Section title="Working towards">
          {data?.goals?.length ? (
            data.goals.map((goal: any) => (
              <View key={goal.id} style={{ marginBottom: 24 }}>
                <View style={{ flexDirection: "row", gap: 12 }}>
                  <Text style={styles.name}>{goal.title}</Text>
                  <Text style={{ fontSize: 17, color: goal.isEarned ? colors.success : colors.text }}>
                    {goal.isEarned ? "Done" : `${goal.current} of ${goal.target}`}
                  </Text>
                </View>
                <Text style={{ fontSize: 16, lineHeight: 23, color: colors.textSecondary }}>{goal.description}</Text>
                <View style={[styles.track, { backgroundColor: colors.border }]}>
                  <View style={{ height: 4, width: `${Math.min(100, goal.progress * 100)}%`, backgroundColor: colors.line }} />
                </View>
              </View>
            ))
          ) : (
            <Text style={{ fontSize: 16, color: colors.textSecondary }}>No goals right now.</Text>
          )}
        </Section>

        <Section title="Badges">
          {data?.userBadges?.length ? (
            data.userBadges.map((ub: any) => (
              <View key={ub.id} style={[styles.badge, { borderTopColor: colors.border }]}>
                <Icon name="ribbon" size={30} color={colors.accent} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{sentenceCase(ub.badge.name)}</Text>
                  {ub.badge.description ? (
                    <Text style={{ fontSize: 16, lineHeight: 23, color: colors.textSecondary }}>{ub.badge.description}</Text>
                  ) : null}
                </View>
                <Text style={{ fontSize: 15, lineHeight: 24, color: colors.textSecondary }}>
                  {new Date(ub.earnedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                </Text>
              </View>
            ))
          ) : (
            <Text style={{ fontSize: 16, color: colors.textSecondary }}>You have not earned a badge yet.</Text>
          )}
        </Section>
      </ScrollView>
    </Shell>
  );
}

const styles = StyleSheet.create({
  totals: { flexDirection: "row", gap: 16, padding: 20 },
  totalLabel: { fontSize: 16, lineHeight: 22 },
  name: { flex: 1, fontSize: 18, lineHeight: 24, fontWeight: "700" },
  track: { height: 4, marginTop: 10 },
  badge: { flexDirection: "row", gap: 16, paddingVertical: 16, borderTopWidth: 1 },
});
