import { useCallback, useEffect, useState } from "react";
import { Modal, RefreshControl, ScrollView, TouchableOpacity, View } from "react-native";
import { Text, TextInput } from "../../../src/components/common/Text";
import { Icon } from "../../../src/components/common/Icon";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { CitizenShell } from "../../../src/components/citizen/CitizenShell";
import { CrimeBookLoader } from "../../../src/components/common/CrimeBookLoader";
import { LoadingState } from "../../../src/components/common/LoadingState";
import {
  fetchCommunityReport,
  fetchReportConfirmations,
  submitReportConfirmation,
  resolveReportIncident,
  fetchReportVotes,
  submitReportVote,
  fetchReportComments,
  submitReportComment,
} from "../../../src/auth/api";
import { LinkRow } from "../../../src/components/common/LinkRow";
import type { 
  ConfirmAccess,
  CommunityReportPayload, 
  ReportConfirmationListItem, 
  VoteType,
  IncidentComment,
} from "../../../src/auth/types";
import { themed } from "../../../src/theme/themed";
import { useTheme } from "../../../src/theme/ThemeContext";
import { Fact } from "../../../src/components/common/ProfileParts";
import { ScreenTitle } from "../../../src/components/common/ScreenTitle";
import { crimeLabel, dateTime, shortDate } from "../../../src/constants/labels";
import { HEADING_FONT } from "../../../src/theme/fonts";

const LOCKED: Record<Exclude<ConfirmAccess, "allowed">, { note: string; action?: string }> = {
  not_verified: { note: "Only verified citizens can confirm or dispute reports, so police can rely on them.", action: "Verify who you are" },
  in_review: { note: "We are still checking your ID. You can confirm or dispute reports once it is approved." },
  rejected: { note: "Your ID was not approved, so you can't confirm or dispute reports yet.", action: "Send your ID again" },
};

export default function CommunityReportDetail() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const reportId = String(id ?? "");

  const [report, setReport] = useState<CommunityReportPayload | null>(null);
  const [confirmations, setConfirmations] = useState<ReportConfirmationListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<boolean>(true);
  const [commentDraft, setCommentDraft] = useState("");
  const [isResolving, setIsResolving] = useState(false);
  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [resolveStatus, setResolveStatus] = useState<"CONFIRMED" | "DISPUTED">("CONFIRMED");
  const [upvotes, setUpvotes] = useState(0);
  const [downvotes, setDownvotes] = useState(0);
  const [myVote, setMyVote] = useState<VoteType | null>(null);
  const [comments, setComments] = useState<IncidentComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentInput, setCommentInput] = useState("");
  const [commentSending, setCommentSending] = useState(false);

  const load = useCallback(
    async (mode?: "refresh") => {
      if (!reportId) return;
      setError(null);
      if (mode === "refresh") setRefreshing(true);
      else setLoading(true);
      try {
        const [{ report: r }, { items }] = await Promise.all([
          fetchCommunityReport(reportId),
          fetchReportConfirmations(reportId),
        ]);
        setReport(r);
        setConfirmations(items);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load report");
        setReport(null);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [reportId]
  );

  const loadSocial = useCallback(async () => {
    if (!reportId) return;
    try {
      const { counts, myVote: mv } = await fetchReportVotes(reportId);
      setUpvotes(counts.UPVOTE);
      setDownvotes(counts.DOWNVOTE);
      setMyVote(mv);
    } catch (e) {
      console.error("Votes fetch error", e);
    }

    setCommentsLoading(true);
    try {
      const { items } = await fetchReportComments(reportId);
      setComments(items);
    } catch (e) {
      console.error("Comments fetch error", e);
    } finally {
      setCommentsLoading(false);
    }
  }, [reportId]);

  useEffect(() => {
    load();
    loadSocial();
  }, [load, loadSocial]);

  const openModal = (isConfirm: boolean) => {
    setPendingConfirm(isConfirm);
    setCommentDraft("");
    setModalOpen(true);
  };

  const submit = async () => {
    if (!reportId || submitting) return;
    setSubmitting(true);
    try {
      await submitReportConfirmation(reportId, {
        isConfirmed: pendingConfirm,
        comment: commentDraft.trim() || undefined,
      });
      setModalOpen(false);
      await load("refresh");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSubmitting(false);
    }
  };

  const onResolve = async () => {
    if (!reportId || isResolving) return;
    setIsResolving(true);
    try {
      await resolveReportIncident(reportId, {
        status: resolveStatus,
        notes: commentDraft.trim() || undefined,
      });
      setResolveModalOpen(false);
      await load("refresh");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not process resolution");
    } finally {
      setIsResolving(false);
    }
  };

  const handleVote = async (voteType: VoteType) => {
    if (!reportId) return;
    const newVote = myVote === voteType ? null : voteType;
    try {
      const { counts, myVote: mv } = await submitReportVote(reportId, newVote);
      setUpvotes(counts.UPVOTE);
      setDownvotes(counts.DOWNVOTE);
      setMyVote(mv);
    } catch (e) {
      console.error("Vote error", e);
    }
  };

  const handleAddComment = async () => {
    const text = commentInput.trim();
    if (!text || !reportId || commentSending) return;
    setCommentSending(true);
    try {
      const { comment } = await submitReportComment(reportId, text);
      setComments((prev) => [comment, ...prev]);
      setCommentInput("");
    } catch (e) {
      console.error("Comment error", e);
    } finally {
      setCommentSending(false);
    }
  };

  const locked = report && !report.isOwnReport && report.confirmAccess !== "allowed" ? LOCKED[report.confirmAccess] : null;

  return (
    <CitizenShell>
      <StatusBar style="auto" />

      {loading && !report ? (
        <LoadingState fullScreen message="Loading incident details…" />
      ) : (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load("refresh")} />}
      >
        <ScreenTitle
          title={report ? crimeLabel(report) : "Incident"}
          subtitle={report ? report.locationLabel || report.locationAddress || undefined : undefined}
          back="/(citizen)/community"
        />
        {error && !loading && <Text style={styles.errorText}>{error}</Text>}

        {report && (
          <>
            <Text style={styles.body}>{report.description}</Text>
            <View style={{ marginTop: 20, marginBottom: 24 }}>
              <Fact label="When" value={dateTime(report.incidentTime)} />
              <Fact label="Confirmed by" value={`${report.communityConfirmCount} ${report.communityConfirmCount === 1 ? "person" : "people"}`} />
              {report.isPoliceVerified ? <Fact label="Police" value="Verified" /> : null}
            </View>

            {report.status === "POLICE_RESOLVED" && report.isOwnReport && (
              <View style={styles.resolvePromptCard}>
                <Text style={styles.resolveTitle}>Is it settled?</Text>
                <Text style={styles.resolveText}>
                  The police have marked this as resolved.
                </Text>
                <View style={styles.resolveActions}>
                  <TouchableOpacity
                    style={[styles.resolveBtn, styles.resolveBtnConfirm]}
                    onPress={() => {
                      setResolveStatus("CONFIRMED");
                      setCommentDraft("");
                      setResolveModalOpen(true);
                    }}
                  >
                    <Text style={styles.resolveBtnText}>Yes, it is</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.resolveBtn, styles.resolveBtnDispute]}
                    onPress={() => {
                      setResolveStatus("DISPUTED");
                      setCommentDraft("");
                      setResolveModalOpen(true);
                    }}
                  >
                    <Text style={[styles.resolveBtnText, { color: ui.text }]}>No, not yet</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <View style={styles.socialActionRow}>
              <TouchableOpacity 
                style={[styles.voteBtn, myVote === "UPVOTE" && styles.voteBtnActive]} 
                onPress={() => handleVote("UPVOTE")}
              >
                <Icon 
                  name={myVote === "UPVOTE" ? "thumbs-up" : "thumbs-up-outline"} 
                  size={18} 
                  color={myVote === "UPVOTE" ? ui.onFill : ui.accent} 
                />
                <Text style={[styles.voteBtnText, myVote === "UPVOTE" && styles.voteBtnTextActive]}>
                  {upvotes}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.voteBtn, myVote === "DOWNVOTE" && styles.voteBtnActiveDown]} 
                onPress={() => handleVote("DOWNVOTE")}
              >
                <Icon 
                  name={myVote === "DOWNVOTE" ? "thumbs-down" : "thumbs-down-outline"} 
                  size={18} 
                  color={myVote === "DOWNVOTE" ? ui.onFill : ui.danger} 
                />
                <Text style={[styles.voteBtnText, myVote === "DOWNVOTE" && styles.voteBtnTextActive]}>
                  {downvotes}
                </Text>
              </TouchableOpacity>
            </View>

            {locked && (
              <View style={{ marginBottom: 20 }}>
                <Text style={styles.hint}>{locked.note}</Text>
                {locked.action ? (
                  <LinkRow
                    icon="shield-checkmark"
                    title={locked.action}
                    detail="You need a photo of your ID"
                    onPress={() => router.push("/(auth)/verify/citizen-step1")}
                  />
                ) : null}
              </View>
            )}

            {!report.isOwnReport && !locked && (
              <View style={styles.actions}>
                <TouchableOpacity
                  style={[styles.btn, styles.btnPrimary]}
                  onPress={() => openModal(true)}
                  disabled={submitting}
                >
                  <Text style={styles.btnPrimaryText}>I saw this too</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, styles.btnOutline]}
                  onPress={() => openModal(false)}
                  disabled={submitting}
                >
                  <Text style={styles.btnOutlineText}>This is wrong</Text>
                </TouchableOpacity>
              </View>
            )}

            {report.isOwnReport && (
              <Text style={styles.hint}>This is your report. Verified citizens can confirm or dispute it.</Text>
            )}

            {report.myConfirmation && (
              <Text style={styles.yourVote}>
                You said: {report.myConfirmation.isConfirmed ? "I saw this too" : "This is wrong"}
                {report.myConfirmation.comment ? `. “${report.myConfirmation.comment}”` : ""}
              </Text>
            )}

            <Text style={styles.sectionTitle}>What neighbours say</Text>
            <View style={styles.commentComposer}>
              <TextInput
                style={styles.commentInput}
                placeholder="Add a comment…"
                value={commentInput}
                onChangeText={setCommentInput}
                multiline
                editable={!commentSending}
              />
              <TouchableOpacity
                style={[styles.commentSendBtn, !commentInput.trim() && styles.commentSendBtnDisabled]}
                onPress={handleAddComment}
                disabled={!commentInput.trim() || commentSending}
              >
                {commentSending ? <CrimeBookLoader size="small" barColor={ui.onFill} ballColor={ui.onFillSoft} /> : <Icon name="send" size={16} color={ui.onFill} />}
              </TouchableOpacity>
            </View>

            {commentsLoading && comments.length === 0 ? (
              <LoadingState size="small" message="Loading comments…" />
            ) : null}

            {comments.map((c) => (
              <View key={c.id} style={styles.commentCard}>
                <View style={styles.commentHeader}>
                  <View style={styles.commentAvatar}>
                    <Text style={styles.avatarText}>{c.user.name.charAt(0).toUpperCase()}</Text>
                  </View>
                  <View>
                    <Text style={styles.commentUser}>{c.user.name}</Text>
                    <Text style={styles.commentDate}>{shortDate(c.createdAt)}</Text>
                  </View>
                </View>
                <Text style={styles.commentContent}>{c.content}</Text>
              </View>
            ))}

            <Text style={[styles.sectionTitle, { marginTop: 20 }]}>Who confirmed it</Text>
            {confirmations.length === 0 ? (
              <Text style={styles.muted}>Nobody yet.</Text>
            ) : (
              confirmations.map((c) => (
                <View key={c.id} style={styles.confRow}>
                  <Text style={styles.confName}>{c.user.displayName}</Text>
                  <Text style={styles.confBadge}>{c.isConfirmed ? "Confirmed" : "Disputed"}</Text>
                  {c.comment ? <Text style={styles.confComment}>{c.comment}</Text> : null}
                  <Text style={styles.confTime}>
                    {dateTime(c.createdAt)}
                  </Text>
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>
      )}

      <Modal visible={modalOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {pendingConfirm ? "Confirm this report?" : "Dispute this report?"}
            </Text>
            <Text style={styles.modalHint}>Optional comment (max 2000 characters)</Text>
            <TextInput
              style={styles.input}
              multiline
              placeholder="Add context…"
              value={commentDraft}
              onChangeText={setCommentDraft}
              maxLength={2000}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.btn, styles.btnOutline, { flex: 1 }]}
                onPress={() => setModalOpen(false)}
                disabled={submitting}
              >
                <Text style={styles.btnOutlineText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, styles.btnPrimary, { flex: 1 }]}
                onPress={submit}
                disabled={submitting}
              >
                {submitting ? (
                  <CrimeBookLoader size="small" barColor={ui.onFill} ballColor={ui.onFillSoft} />
                ) : (
                  <Text style={styles.btnPrimaryText}>Submit</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={resolveModalOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {resolveStatus === "CONFIRMED" ? "It is settled" : "It is not settled"}
            </Text>
            <Text style={styles.modalHint}>
              {resolveStatus === "CONFIRMED"
                ? "Add anything officers should know. You can leave this empty."
                : "Tell officers what is still going on."}
            </Text>
            <TextInput
              style={styles.input}
              multiline
              placeholder="Add your notes…"
              value={commentDraft}
              onChangeText={setCommentDraft}
              maxLength={2000}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.btn, styles.btnOutline, { flex: 1 }]}
                onPress={() => setResolveModalOpen(false)}
                disabled={isResolving}
              >
                <Text style={styles.btnOutlineText}>Go Back</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btn, resolveStatus === "CONFIRMED" ? styles.btnPrimary : { backgroundColor: ui.sos }, { flex: 1 }]}
                onPress={onResolve}
                disabled={isResolving}
              >
                {isResolving ? (
                  <CrimeBookLoader size="small" barColor={ui.onFill} ballColor={ui.onFillSoft} />
                ) : (
                  <Text style={styles.btnPrimaryText}>
                    {resolveStatus === "CONFIRMED" ? "Confirm Solved" : "Send Dispute"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </CitizenShell>
  );
}

const useStyles = themed((ui) => ({
  scroll: { flex: 1 },
  container: { paddingHorizontal: 20, paddingBottom: 40 },
  muted: { color: ui.textSecondary, fontSize: 16 },
  errorText: { color: ui.danger, marginBottom: 12 },
  body: { fontSize: 18, color: ui.text, lineHeight: 28 },
  actions: { flexDirection: "row", gap: 4, marginBottom: 20 },
  btn: { flex: 1, minHeight: 60, paddingHorizontal: 18, justifyContent: "center" },
  btnPrimary: { backgroundColor: ui.fill },
  btnPrimaryText: { color: ui.onFill, fontWeight: "700", fontSize: 18 },
  btnOutline: { backgroundColor: ui.surfaceFaint },
  btnOutlineText: { color: ui.text, fontWeight: "700", fontSize: 18 },
  hint: { fontSize: 16, lineHeight: 23, color: ui.textSecondary, marginVertical: 14 },
  yourVote: { fontSize: 16, lineHeight: 23, color: ui.text, marginBottom: 12 },
  sectionTitle: { fontSize: 26, lineHeight: 32, fontFamily: HEADING_FONT, color: ui.text, marginTop: 12, marginBottom: 14 },
  confRow: { borderTopWidth: 1, borderTopColor: ui.border, paddingVertical: 14 },
  confName: { fontSize: 17, fontWeight: "700", color: ui.text },
  confBadge: { fontSize: 16, color: ui.text },
  confComment: { fontSize: 16, color: ui.textSecondary, marginTop: 6 },
  confTime: { fontSize: 15, color: ui.textSecondary, marginTop: 4 },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(4,24,47,0.6)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: ui.bg, padding: 24, paddingBottom: 36 },
  modalTitle: { fontSize: 24, lineHeight: 30, fontFamily: HEADING_FONT, color: ui.text },
  modalHint: { fontSize: 16, lineHeight: 23, color: ui.textSecondary, marginTop: 6 },
  input: { marginTop: 14, minHeight: 100, backgroundColor: ui.surfaceFaint, borderBottomWidth: 2, borderBottomColor: ui.borderStrong, padding: 14, fontSize: 17, textAlignVertical: "top" },
  modalActions: { flexDirection: "row", gap: 4, marginTop: 20 },

  resolvePromptCard: { backgroundColor: ui.accentSoft, padding: 20, marginHorizontal: -20, marginBottom: 20 },
  resolveTitle: { fontSize: 24, lineHeight: 30, fontFamily: HEADING_FONT, color: ui.text },
  resolveText: { fontSize: 17, color: ui.text, lineHeight: 25, marginTop: 4, marginBottom: 16 },
  resolveActions: { flexDirection: "row", gap: 4 },
  resolveBtn: { flex: 1, minHeight: 60, paddingHorizontal: 18, justifyContent: "center" },
  resolveBtnConfirm: { backgroundColor: ui.fill },
  resolveBtnDispute: { backgroundColor: ui.bg },
  resolveBtnText: { color: ui.onFill, fontWeight: "700", fontSize: 18 },
  socialActionRow: { flexDirection: "row", gap: 4, marginBottom: 4 },
  voteBtn: { flex: 1, flexDirection: "row", alignItems: "center", backgroundColor: ui.surfaceFaint, paddingHorizontal: 18, minHeight: 56, gap: 12 },
  voteBtnActive: {
    backgroundColor: ui.fill,
  },
  voteBtnActiveDown: {
    backgroundColor: ui.sos,
  },
  voteBtnText: { fontSize: 18, fontWeight: "700", color: ui.text },
  voteBtnTextActive: {
    color: ui.onFill,
  },
  commentComposer: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 20,
  },
  commentInput: { flex: 1, minHeight: 52, maxHeight: 120, backgroundColor: ui.surfaceFaint, borderBottomWidth: 2, borderBottomColor: ui.borderStrong, paddingHorizontal: 14, paddingVertical: 14, fontSize: 17, color: ui.text },
  commentSendBtn: { width: 52, height: 52, backgroundColor: ui.fill, alignItems: "center", justifyContent: "center" },
  commentSendBtnDisabled: { backgroundColor: ui.fillDisabled },
  commentCard: { borderTopWidth: 1, borderTopColor: ui.border, paddingVertical: 14 },
  commentHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  commentAvatar: { width: 40, height: 40, backgroundColor: ui.fillAlt, justifyContent: "center", alignItems: "center" },
  avatarText: { fontSize: 18, fontWeight: "700", color: ui.onFill },
  commentUser: { fontSize: 17, fontWeight: "700", color: ui.text },
  commentDate: { fontSize: 15, color: ui.textSecondary },
  commentContent: { fontSize: 17, color: ui.text, lineHeight: 25 },
}));
