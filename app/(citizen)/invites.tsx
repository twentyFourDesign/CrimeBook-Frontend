"use client";

import { useCallback, useEffect, useState } from "react";
import { View, TouchableOpacity, ScrollView, RefreshControl, Alert } from "react-native";
import { Text } from "../../src/components/common/Text";
import { CrimeBookLoader } from "../../src/components/common/CrimeBookLoader";
import { Icon } from "../../src/components/common/Icon";
import { useRouter } from "expo-router";
import { CitizenShell } from "../../src/components/citizen/CitizenShell";
import { fetchMyInvites, respondToGroupInvite } from "../../src/auth/api";
import type { GroupInvite } from "../../src/auth/types";
import { Skeleton } from "../../src/components/common/Skeleton";
import { ScreenTitle } from "../../src/components/common/ScreenTitle";
import { sentenceCase, shortDate } from "../../src/constants/labels";
import { themed } from "../../src/theme/themed";
import { useTheme } from "../../src/theme/ThemeContext";
import { HEADING_FONT } from "../../src/theme/fonts";

export default function InvitesScreen() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const router = useRouter();
  const [invites, setInvites] = useState<GroupInvite[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [respondingId, setRespondingId] = useState<string | null>(null);

  const load = useCallback(async (mode?: "refresh") => {
    if (mode === "refresh") setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetchMyInvites();
      setInvites(res.invites);
    } catch (e) {
      console.error("Failed to load invites:", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRespond = async (id: string, accept: boolean, groupId: string) => {
    try {
      setRespondingId(id);
      const res = await respondToGroupInvite(id, accept);
      if (res.success) {
        if (accept) {
          router.push(`/(citizen)/group/${groupId}`);
        } else {
          Alert.alert("Success", "Invite declined.");
          load();
        }
      }
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Response failed");
    } finally {
      setRespondingId(null);
    }
  };

  const pendingInvites = invites.filter((i) => i.status === "PENDING" || !i.status);
  const historyInvites = invites.filter((i) => i.status && i.status !== "PENDING");

  return (
    <CitizenShell>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load("refresh")} />}
      >
        <ScreenTitle title="Group invites" back="/(citizen)/profile" />

                {loading && !refreshing ? (
          [1, 2].map((i) => (
            <View key={i} style={styles.inviteCard}>
              <View style={styles.inviteInfo}>
                <Skeleton width="60%" height={16} style={{ marginBottom: 6 }} />
                <Skeleton width="40%" height={12} />
              </View>
            </View>
          ))
        ) : pendingInvites.length === 0 ? (
          <Text style={styles.emptyText}>You have no invites right now.</Text>
        ) : (
          pendingInvites.map((inv) => (
            <View key={inv.id} style={styles.inviteCard}>
              <View style={styles.inviteInfo}>
                <Text style={styles.inviteGroupName}>{inv.group.name}</Text>
                <Text style={styles.inviteMeta}>Invited by @{inv.inviter.username}</Text>
              </View>
              <View style={styles.inviteActions}>
                {respondingId === inv.id ? (
                  <CrimeBookLoader size="small" ballColor={ui.accent} />
                ) : (
                  <>
                    <TouchableOpacity
                      style={styles.declineBtn}
                      onPress={() => onRespond(inv.id, false, inv.groupId)}
                    >
                      <Text style={styles.declineText}>Decline</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.acceptBtn}
                      onPress={() => onRespond(inv.id, true, inv.groupId)}
                    >
                      <Text style={styles.acceptText}>Accept</Text>
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>
          ))
        )}

        {historyInvites.length > 0 && (
          <>
            <Text style={[styles.sectionTitle]}>Earlier invites</Text>
            {historyInvites.map((inv) => (
              <View key={inv.id} style={[styles.inviteCard]}>
                <View style={styles.inviteInfo}>
                  <Text style={styles.inviteGroupName}>{inv.group.name}</Text>
                  <Text style={styles.inviteStatus}>
                    {sentenceCase(inv.status)}, {shortDate(inv.updatedAt)}
                  </Text>
                </View>
                <Icon
                  name={inv.status === "ACCEPTED" ? "checkmark-circle" : "close-circle"}
                  size={24}
                  color={inv.status === "ACCEPTED" ? ui.success : ui.danger}
                />
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </CitizenShell>
  );
}

const useStyles = themed((ui) => ({
  container: { paddingHorizontal: 20, paddingBottom: 32 },
  sectionTitle: { fontSize: 26, lineHeight: 32, fontFamily: HEADING_FONT, color: ui.text, marginTop: 24, marginBottom: 14 },
  inviteCard: { borderTopWidth: 1, borderTopColor: ui.border, paddingVertical: 16, flexDirection: "row", alignItems: "center", gap: 12 },
  inviteInfo: { flex: 1 },
  inviteGroupName: { fontSize: 18, lineHeight: 24, fontWeight: "700", color: ui.text },
  inviteMeta: { fontSize: 16, color: ui.textSecondary },
  inviteStatus: { fontSize: 16, color: ui.textSecondary },
  inviteActions: { flexDirection: "row", gap: 4, alignItems: "center" },
  declineBtn: { minHeight: 48, justifyContent: "center", paddingHorizontal: 16, backgroundColor: ui.surfaceFaint },
  declineText: { fontSize: 17, fontWeight: "700", color: ui.text },
  acceptBtn: { minHeight: 48, justifyContent: "center", paddingHorizontal: 16, backgroundColor: ui.fill },
  acceptText: { fontSize: 17, fontWeight: "700", color: ui.onFill },
  emptyText: { fontSize: 17, color: ui.textSecondary } }));
