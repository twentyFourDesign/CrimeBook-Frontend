import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  Alert,
  Image,
  Linking,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Text, TextInput } from "../../../src/components/common/Text";
import { CrimeBookLoader } from "../../../src/components/common/CrimeBookLoader";
import { LoadingState } from "../../../src/components/common/LoadingState";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { Audio, ResizeMode, Video } from "expo-av";
import { Icon } from "../../../src/components/common/Icon";
import { useLocalSearchParams, useRouter } from "expo-router";
import { CitizenShell } from "../../../src/components/citizen/CitizenShell";
import { Skeleton } from "../../../src/components/common/Skeleton";
import { 
  fetchReportDetail, 
  fetchReportMessages, 
  sendReportMessage,
  fetchReportVotes,
  submitReportVote,
  fetchReportComments,
  submitReportComment
} from "../../../src/auth/api";
import type {
  PoliceMediaItem,
  ReportDetailPayload,
  ReportMediaItem,
  ReportMessageItem,
  IncidentComment,
  VoteType } from "../../../src/auth/types";
import { ForensicBreakdown } from "../../../src/components/report/ForensicBreakdown";
import { themed } from "../../../src/theme/themed";
import { useTheme } from "../../../src/theme/ThemeContext";
import { MAP_DARK, MAP_LIGHT } from "../../../src/theme/mapStyle";
import { ProgressLine, reportStages } from "../../../src/components/common/Line";
import { ReportPlaceholder } from "../../../src/components/community/SourceImage";
import { ScreenTitle } from "../../../src/components/common/ScreenTitle";
import { Slab } from "../../../src/components/common/Slab";
import { crimeLabel, dateTime, sentenceCase, shortDate, statusLabel } from "../../../src/constants/labels";

function openMaps(lat: number, lng: number) {
  const url = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  Linking.openURL(url).catch(() => null);
}

function openUrl(url: string) {
  Linking.openURL(url).catch(() => null);
}

function isLikelyVideo(urlOrName: string) {
  return /\.(mp4|mov|webm|m4v)$/i.test(urlOrName);
}

function isLikelyImage(urlOrName: string) {
  return /\.(jpg|jpeg|png|webp|gif)$/i.test(urlOrName);
}

function isLikelyAudio(urlOrName: string) {
  return /\.(m4a|mp3|wav|aac|caf|3gp)$/i.test(urlOrName);
}

function isPoliceSenderRole(role: string) {
  return role === "POLICE_OFFICER" || role === "POLICE_COMMAND";
}

type SectionKey = "details" | "content" | "forensics" | "police" | "messages" | "social";

const defaultExpanded = (): Record<SectionKey, boolean> => ({
  details: false,
  content: true,
  forensics: false,
  police: false,
  messages: false,
  social: false });

function CollapsibleSection({
  sectionKey,
  title,
  expanded,
  onToggle,
  children,
  summary }: {
  sectionKey: SectionKey;
  title: string;
  expanded: boolean;
  onToggle: (key: SectionKey) => void;
  children: ReactNode;
  /** One line when collapsed (e.g. status text) */
  summary?: string;
}) {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  return (
    <View style={styles.accordionOuter}>
      <TouchableOpacity
        style={styles.accordionHeader}
        onPress={() => onToggle(sectionKey)}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
      >
                <View style={styles.sectionHeaderText}>
          <Text style={styles.sectionHeaderTitle}>{title}</Text>
          {!expanded && summary ? (
            <Text style={styles.accordionSummary} numberOfLines={2}>
              {summary}
            </Text>
          ) : null}
        </View>
        <Icon name={expanded ? "chevron-up" : "chevron-down"} size={22} color={ui.textSecondary} />
      </TouchableOpacity>
      {expanded ? <View style={styles.accordionBody}>{children}</View> : null}
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

function Subheading({ children }: { children: string }) {
  const styles = useStyles();
  return <Text style={styles.subheading}>{children}</Text>;
}

function CitizenMediaCard({
  m,
  playingKey,
  playKey,
  onPlayPause }: {
  m: ReportMediaItem;
  playingKey: string | null;
  playKey: string;
  onPlayPause: (key: string, uri: string) => void;
}) {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const target = `${m.fileName} ${m.fileUrl}`;
  const showImage = m.mediaType === "PHOTO" || isLikelyImage(target);
  const showVideo = m.mediaType === "VIDEO" || isLikelyVideo(target);
  const showAudio = m.mediaType === "AUDIO" || m.mediaType === "STATEMENT" || isLikelyAudio(target);

  return (
    <View style={styles.previewCard}>
      <Text style={styles.previewFileName}>{m.fileName}</Text>
      <Text style={styles.previewMeta}>{sentenceCase(m.mediaType)}</Text>

      {showImage ? (
        <TouchableOpacity activeOpacity={0.9} onPress={() => openUrl(m.fileUrl)}>
          <Image source={{ uri: m.fileUrl }} style={styles.imagePreview} resizeMode="cover" />
        </TouchableOpacity>
      ) : null}

      {showVideo ? (
        <Video
          source={{ uri: m.fileUrl }}
          style={styles.videoPreview}
          useNativeControls
          resizeMode={ResizeMode.CONTAIN}
        />
      ) : null}

      {showAudio ? (
        <TouchableOpacity
          style={styles.audioBtn}
          activeOpacity={0.85}
          onPress={() => onPlayPause(playKey, m.fileUrl)}
        >
          <Icon
            name={playingKey === playKey ? "pause-circle-outline" : "play-circle-outline"}
            size={20}
            color={ui.accent}
          />
          <Text style={styles.audioBtnText}>{playingKey === playKey ? "Pause" : "Play audio"}</Text>
        </TouchableOpacity>
      ) : null}

      {!showImage && !showVideo && !showAudio ? (
        <TouchableOpacity style={styles.openBtn} activeOpacity={0.85} onPress={() => openUrl(m.fileUrl)}>
          <Text style={styles.openBtnText}>Open file</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

function PoliceEvidenceCard({
  item,
  playingKey,
  playKey,
  onPlayPause }: {
  item: PoliceMediaItem;
  playingKey: string | null;
  playKey: string;
  onPlayPause: (key: string, uri: string) => void;
}) {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const et = item.evidenceType.toUpperCase();
  const target = `${item.fileName} ${item.fileUrl}`;
  const showImage = et === "PHOTO" || isLikelyImage(target);
  const showVideo = et === "VIDEO" || et === "BODYCAM" || isLikelyVideo(target);
  const showAudio = et === "STATEMENT" || isLikelyAudio(target);

  return (
    <View style={styles.previewCard}>
      <Text style={styles.previewFileName}>{item.fileName}</Text>
      <Text style={styles.previewMeta}>
        {sentenceCase(item.evidenceType)}, {dateTime(item.capturedAt)}
      </Text>

      {showImage ? (
        <TouchableOpacity activeOpacity={0.9} onPress={() => openUrl(item.fileUrl)}>
          <Image source={{ uri: item.fileUrl }} style={styles.imagePreview} resizeMode="cover" />
        </TouchableOpacity>
      ) : null}

      {showVideo ? (
        <Video
          source={{ uri: item.fileUrl }}
          style={styles.videoPreview}
          useNativeControls
          resizeMode={ResizeMode.CONTAIN}
        />
      ) : null}

      {showAudio ? (
        <TouchableOpacity
          style={styles.audioBtn}
          activeOpacity={0.85}
          onPress={() => onPlayPause(playKey, item.fileUrl)}
        >
          <Icon
            name={playingKey === playKey ? "pause-circle-outline" : "play-circle-outline"}
            size={20}
            color={ui.accent}
          />
          <Text style={styles.audioBtnText}>{playingKey === playKey ? "Pause" : "Play audio"}</Text>
        </TouchableOpacity>
      ) : null}

      {!showImage && !showVideo && !showAudio ? (
        <TouchableOpacity style={styles.openBtn} activeOpacity={0.85} onPress={() => openUrl(item.fileUrl)}>
          <Text style={styles.openBtnText}>Open attachment</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export default function ReportDetailScreen() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const { isDark } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [report, setReport] = useState<ReportDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<SectionKey, boolean>>(defaultExpanded);
  const [playingAudioKey, setPlayingAudioKey] = useState<string | null>(null);
  const audioRef = useRef<Audio.Sound | null>(null);
  const [threadMessages, setThreadMessages] = useState<ReportMessageItem[]>([]);
  const [threadLoading, setThreadLoading] = useState(false);
  const [threadSending, setThreadSending] = useState(false);
  const [threadInput, setThreadInput] = useState("");
  const [threadError, setThreadError] = useState<string | null>(null);
  const [upvotes, setUpvotes] = useState(0);
  const [downvotes, setDownvotes] = useState(0);
  const [myVote, setMyVote] = useState<VoteType | null>(null);
  const [comments, setComments] = useState<IncidentComment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentInput, setCommentInput] = useState("");
  const [commentSending, setCommentSending] = useState(false);

  const load = useCallback(async (mode?: "refresh") => {
    if (!id) return;
    setError(null);
    if (mode === "refresh") setRefreshing(true);
    else setLoading(true);
    try {
      const data = await fetchReportDetail(id);
      setReport(data.report);
      if (mode === "refresh") {
        try {
          const { messages } = await fetchReportMessages(id);
          setThreadMessages(messages);
          setThreadError(null);
        } catch {
          /* keep existing thread on refresh failure */
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load report");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!id || !expanded.messages) return;
    let cancelled = false;
    (async () => {
      setThreadError(null);
      setThreadLoading(true);
      try {
        const { messages } = await fetchReportMessages(id);
        if (!cancelled) setThreadMessages(messages);
      } catch (e) {
        if (!cancelled) {
          setThreadError(e instanceof Error ? e.message : "Could not load messages");
          setThreadMessages([]);
        }
      } finally {
        if (!cancelled) setThreadLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, expanded.messages]);
  
  useEffect(() => {
    if (!id || !expanded.social) return;
    (async () => {
      try {
        const { counts, myVote: mv } = await fetchReportVotes(id);
        setUpvotes(counts.UPVOTE);
        setDownvotes(counts.DOWNVOTE);
        setMyVote(mv);
      } catch (e) {
        console.error("Votes fetch error", e);
      }
    })();
    
    (async () => {
      setCommentsLoading(true);
      try {
        const { items } = await fetchReportComments(id);
        setComments(items);
      } catch (e) {
        console.error("Comments fetch error", e);
      } finally {
        setCommentsLoading(false);
      }
    })();
  }, [id, expanded.social]);

  const sendThreadMessage = async () => {
    const text = threadInput.trim();
    if (!text || !id || threadSending) return;
    setThreadSending(true);
    setThreadError(null);
    try {
      const { message } = await sendReportMessage(id, text);
      setThreadMessages((prev) => [...prev, message]);
      setThreadInput("");
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Could not send");
    } finally {
      setThreadSending(false);
    }
  };

  const handleVote = async (voteType: VoteType) => {
    if (!id) return;
    const newVote = myVote === voteType ? null : voteType;
    try {
      const { counts, myVote: mv } = await submitReportVote(id, newVote);
      setUpvotes(counts.UPVOTE);
      setDownvotes(counts.DOWNVOTE);
      setMyVote(mv);
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Could not save vote");
    }
  };

  const handleAddComment = async () => {
    const text = commentInput.trim();
    if (!text || !id || commentSending) return;
    setCommentSending(true);
    try {
      const { comment } = await submitReportComment(id, text);
      setComments((prev) => [comment, ...prev]);
      setCommentInput("");
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Could not add comment");
    } finally {
      setCommentSending(false);
    }
  };

  useEffect(() => {
    return () => {
      const snd = audioRef.current;
      audioRef.current = null;
      if (snd) {
        snd.unloadAsync().catch(() => null);
      }
    };
  }, []);

  const playPauseAudio = async (key: string, uri: string) => {
    if (playingAudioKey === key && audioRef.current) {
      await audioRef.current.pauseAsync().catch(() => null);
      setPlayingAudioKey(null);
      return;
    }
    if (audioRef.current) {
      await audioRef.current.unloadAsync().catch(() => null);
      audioRef.current = null;
    }
    try {
      const { sound } = await Audio.Sound.createAsync({ uri }, { shouldPlay: true });
      audioRef.current = sound;
      setPlayingAudioKey(key);
      sound.setOnPlaybackStatusUpdate((status) => {
        if (!status.isLoaded || status.didJustFinish) {
          setPlayingAudioKey(null);
        }
      });
    } catch {
      setPlayingAudioKey(null);
    }
  };

  const toggleSection = (key: SectionKey) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const hasPoliceInvestigation =
    !!report &&
    ((report.policeMedia?.length ?? 0) > 0 ||
      (report.suspectTags?.length ?? 0) > 0 ||
      (report.policeNotes?.length ?? 0) > 0);

  const showPoliceSection =
    !!report && (hasPoliceInvestigation || !!(report.caseId || report.caseNumber));

  const contentSummary = report
    ? [
      `${report.description.slice(0, 52)}${report.description.length > 52 ? "…" : ""}`,
      report.media.length ? `${report.media.length} file(s)` : "No files",
      report.locationLabel || report.locationAddress || "Map & address",
    ].join(" · ")
    : "";

  const messagesSummary =
    threadMessages.length > 0
      ? `${threadMessages.length} message${threadMessages.length === 1 ? "" : "s"}`
      : report?.caseId
        ? "Chat with officers on this case"
        : "Officers see these once a case is open";

  if (loading && !report) {
    return (
      <CitizenShell>
        <LoadingState fullScreen message="Loading report…" />
      </CitizenShell>
    );
  }

  return (
    <CitizenShell>
      <ScrollView keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load("refresh")} />}
      >
        <ScreenTitle
          title={report ? crimeLabel(report) : "Report"}
          subtitle={report ? report.locationLabel || report.locationAddress || undefined : undefined}
          back="/(citizen)/my-reports"
        />

        {error && (
          <View style={styles.errBox}>
            <Text style={styles.errText}>{error}</Text>
            <TouchableOpacity onPress={() => load()} style={styles.retry}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.replace("/(citizen)/my-reports")} style={styles.retry}>
              <Text style={styles.retryText}>Back to list</Text>
            </TouchableOpacity>
          </View>
        )}

        {report && (
          <>
            {report.media.some((m) => m.mediaType === "PHOTO" || isLikelyImage(m.fileUrl)) ? null : (
              <View style={{ marginBottom: 20 }}>
                <ReportPlaceholder />
              </View>
            )}
            <ProgressLine stages={reportStages(report)} />
            <View style={{ marginTop: 8, marginBottom: 24 }}>
              <Row label="Case number" value={report.caseNumber ?? "No case opened yet"} />
              {report.assignedOfficer ? (
                <Row
                  label="Officer"
                  value={`${report.assignedOfficer.name}${report.assignedOfficer.badgeNumber ? ` (${report.assignedOfficer.badgeNumber})` : ""}`}
                />
              ) : null}
              {report.statusHistory?.filter((h) => h.notes).map((h) => (
                <Row key={h.id} label={statusLabel(h.toStatus)} value={h.notes!} />
              ))}
            </View>

            <CollapsibleSection
              sectionKey="details"
              title="How you sent it"
              expanded={expanded.details}
              onToggle={toggleSection}
              summary={`${report.isAnonymous ? "Without your name" : "With your name"}, ${sentenceCase(report.visibility).toLowerCase()}`}
            >
                            <Row label="Submitted" value={dateTime(report.createdAt)} />
              <Row label="Last updated" value={dateTime(report.updatedAt)} />
              <Row label="Incident time" value={dateTime(report.incidentTime)} />
              <Row label="Happening now" value={report.isHappeningNow ? "Yes" : "No"} />
                            <Row label="Who can see it" value={sentenceCase(report.visibility)} />
              <Row label="Your name" value={report.isAnonymous ? "Hidden" : "Shown"} />
              <Row label="Confirmed by" value={`${report.communityConfirmCount} ${report.communityConfirmCount === 1 ? "person" : "people"}`} />
              <Row label="Location precision" value={sentenceCase(report.locationPrecision)} />
            </CollapsibleSection>

            <CollapsibleSection
              sectionKey="social"
              title="What neighbours say"
              expanded={expanded.social}
              onToggle={toggleSection}
              summary={comments.length || upvotes || downvotes ? `${upvotes} agree, ${downvotes} disagree, ${comments.length} comment${comments.length === 1 ? "" : "s"}` : "Votes and comments"}
            >
              <View style={styles.socialActionRow}>
                <TouchableOpacity 
                  style={[styles.voteBtn, myVote === "UPVOTE" && styles.voteBtnActive]} 
                  onPress={() => handleVote("UPVOTE")}
                  activeOpacity={0.7}
                >
                  <Icon 
                    name={myVote === "UPVOTE" ? "thumbs-up" : "thumbs-up-outline"} 
                    size={20} 
                    color={myVote === "UPVOTE" ? ui.onFill : ui.accent} 
                  />
                  <Text style={[styles.voteBtnText, myVote === "UPVOTE" && styles.voteBtnTextActive]}>
                    {upvotes}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.voteBtn, myVote === "DOWNVOTE" && styles.voteBtnActiveDown]} 
                  onPress={() => handleVote("DOWNVOTE")}
                  activeOpacity={0.7}
                >
                  <Icon 
                    name={myVote === "DOWNVOTE" ? "thumbs-down" : "thumbs-down-outline"} 
                    size={20} 
                    color={myVote === "DOWNVOTE" ? ui.onFill : ui.danger} 
                  />
                  <Text style={[styles.voteBtnText, myVote === "DOWNVOTE" && styles.voteBtnTextActive]}>
                    {downvotes}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.divider} />
              
              <View style={styles.commentComposer}>
                <TextInput
                  style={styles.commentInput}
                  placeholder="Add a comment…"
                  placeholderTextColor={ui.textTertiary}
                  value={commentInput}
                  onChangeText={setCommentInput}
                  multiline
                  editable={!commentSending}
                />
                <TouchableOpacity
                  style={[styles.commentSendBtn, (!commentInput.trim() || commentSending) && styles.commentSendBtnDisabled]}
                  onPress={handleAddComment}
                  disabled={!commentInput.trim() || commentSending}
                >
                  {commentSending ? (
                    <CrimeBookLoader size="small" barColor={ui.onFill} ballColor={ui.onFillSoft} />
                  ) : (
                    <Icon name="send" size={16} color={ui.onFill} />
                  )}
                </TouchableOpacity>
              </View>

              <View style={styles.commentList}>
                {commentsLoading && comments.length === 0 ? (
                  <CrimeBookLoader size="small" ballColor={ui.accent} />
                ) : null}
                
                {comments.map((c) => (
                  <View key={c.id} style={styles.commentCard}>
                    <View style={styles.commentHeader}>
                      {c.user.avatarUrl ? (
                        <Image source={{ uri: c.user.avatarUrl }} style={styles.commentAvatar} />
                      ) : (
                        <View style={styles.commentAvatarPlaceholder}>
                          <Text style={styles.commentAvatarText}>
                            {c.user.name.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                      )}
                      <View>
                        <Text style={styles.commentUser}>{c.user.name}</Text>
                        <Text style={styles.commentDate}>
                          {shortDate(c.createdAt)}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.commentContent}>{c.content}</Text>
                  </View>
                ))}
                
                {!commentsLoading && comments.length === 0 ? (
                  <Text style={styles.noComments}>No comments yet. Be the first to reply!</Text>
                ) : null}
              </View>
            </CollapsibleSection>

            <CollapsibleSection
              sectionKey="content"
              title="What you reported"
              expanded={expanded.content}
              onToggle={toggleSection}
              summary={contentSummary}
            >
                            <Text style={styles.description}>{report.description}</Text>

              <View style={styles.mergedDivider} />
              <Subheading>{report.media.length ? "Files you added" : "You added no files"}</Subheading>
              {report.media.length === 0 ? null : (
                report.media.map((m) => (
                  <CitizenMediaCard
                    key={m.id}
                    m={m}
                    playingKey={playingAudioKey}
                    playKey={`citizen-${m.id}`}
                    onPlayPause={playPauseAudio}
                  />
                ))
              )}

              <View style={styles.mergedDivider} />
              <Subheading>Location</Subheading>
                            {report.locationLabel ? <Text style={styles.bodyText}>{report.locationLabel}</Text> : null}
              {report.locationAddress ? <Text style={styles.bodyText}>{report.locationAddress}</Text> : null}
              <Text style={styles.coords}>
                {report.latitude.toFixed(5)}, {report.longitude.toFixed(5)}
              </Text>
              <View style={styles.mapContainer}>
                <MapView
                  customMapStyle={isDark ? MAP_DARK : MAP_LIGHT}
                  style={styles.map}
                  provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
                  pointerEvents="none"
                  initialRegion={{
                    latitude: report.latitude,
                    longitude: report.longitude,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01 }}
                >
                  <Marker coordinate={{ latitude: report.latitude, longitude: report.longitude }} pinColor={ui.fillAlt} />
                </MapView>
              </View>
              <Slab label="Open in Maps" icon="open-outline" tone="quiet" onPress={() => openMaps(report.latitude, report.longitude)} />
            </CollapsibleSection>

            {report.authenticityAnalysis ? (
              <CollapsibleSection
                sectionKey="forensics"
                title="Automatic checks"
                expanded={expanded.forensics}
                onToggle={toggleSection}
                summary={`${report.authenticityAnalysis.finalScore} out of 100`}
              >
                <ForensicBreakdown analysis={report.authenticityAnalysis} />
              </CollapsibleSection>
            ) : null}

            {showPoliceSection ? (
              <CollapsibleSection
                sectionKey="police"
                title="From the police"
                expanded={expanded.police}
                onToggle={toggleSection}
                summary={
                  hasPoliceInvestigation
                    ? "Files and notes from officers"
                    : "Nothing shared yet"
                }
              >
                {!hasPoliceInvestigation ? (
                  <Text style={styles.muted}>
                    Files and notes from officers will show here.
                  </Text>
                ) : (
                  <>
                    {(report.policeMedia?.length ?? 0) > 0 ? (
                      <>
                        <Text style={styles.investigationSubLabel}>Files</Text>
                                                {report.policeMedia!.map((p) => (
                          <PoliceEvidenceCard
                            key={p.id}
                            item={p}
                            playingKey={playingAudioKey}
                            playKey={`police-${p.id}`}
                            onPlayPause={playPauseAudio}
                          />
                        ))}
                      </>
                    ) : null}

                    {(report.suspectTags?.length ?? 0) > 0 ? (
                      <>
                        <Text style={[styles.investigationSubLabel, { marginTop: 8 }]}>Suspects</Text>
                        <View style={styles.tagsWrap}>
                          {report.suspectTags!.map((tag) => (
                            <View key={tag.id} style={styles.tagChip}>
                              <Text style={styles.tagText}>{tag.alias || tag.description}</Text>
                            </View>
                          ))}
                        </View>
                      </>
                    ) : null}

                    {(report.policeNotes?.length ?? 0) > 0 ? (
                      <>
                        <Text style={[styles.investigationSubLabel, { marginTop: 12 }]}>Notes</Text>
                        {report.policeNotes!.map((n) => (
                          <View key={n.id} style={styles.noteCard}>
                            <Text style={styles.noteAuthor}>{n.officerName}</Text>
                            <Text style={styles.noteContent}>{n.content}</Text>
                            <Text style={styles.noteMeta}>
                              {sentenceCase(n.noteType)}, {dateTime(n.createdAt)}
                            </Text>
                          </View>
                        ))}
                      </>
                    ) : null}
                  </>
                )}
              </CollapsibleSection>
            ) : null}

            <CollapsibleSection
              sectionKey="messages"
              title="Messages"
              expanded={expanded.messages}
              onToggle={toggleSection}
              summary={messagesSummary}
            >
              <Text style={styles.threadHint}>
                {report?.caseId
                  ? "Assigned officers can reply here. Messages are tied to this report."
                  : "You can leave messages now; assigned officers will see them once they open a case."}
              </Text>
              {threadLoading ? (
                <View style={{ gap: 12, marginVertical: 12 }}>
                  {[1, 2].map((i) => (
                    <View key={i} style={[styles.msgRow, i % 2 === 0 ? styles.msgRowPolice : styles.msgRowYou]}>
                      <View style={[styles.msgBubble, i % 2 === 0 ? styles.msgBubblePolice : styles.msgBubbleYou, { width: "70%" }]}>
                        <Skeleton width="40%" height={12} style={{ marginBottom: 6 }} />
                        <Skeleton width="100%" height={14} style={{ marginBottom: 4 }} />
                        <Skeleton width="80%" height={14} />
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}
              {threadError ? <Text style={styles.threadError}>{threadError}</Text> : null}
              <View style={styles.threadList}>
                {threadMessages.map((m) => {
                  const fromPolice = isPoliceSenderRole(m.senderRole);
                  return (
                    <View
                      key={m.id}
                      style={[styles.msgRow, fromPolice ? styles.msgRowPolice : styles.msgRowYou]}
                    >
                      <View style={[styles.msgBubble, fromPolice ? styles.msgBubblePolice : styles.msgBubbleYou]}>
                        <Text style={styles.msgSender}>
                          {fromPolice ? m.senderName : "You"}
                        </Text>
                        <Text style={styles.msgBody}>{m.body}</Text>
                        <Text style={styles.msgTime}>{dateTime(m.createdAt)}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
              <View style={styles.threadComposer}>
                <TextInput
                  style={styles.threadInput}
                  placeholder="Write a message…"
                  placeholderTextColor={ui.textTertiary}
                  value={threadInput}
                  onChangeText={setThreadInput}
                  multiline
                  maxLength={8000}
                  editable={!threadSending}
                />
                <TouchableOpacity
                  style={[styles.threadSendBtn, threadSending && styles.threadSendBtnDisabled]}
                  onPress={sendThreadMessage}
                  disabled={threadSending || !threadInput.trim()}
                  activeOpacity={0.85}
                >
                  {threadSending ? (
                    <CrimeBookLoader size="small" barColor={ui.onFill} ballColor={ui.onFillSoft} />
                  ) : (
                    <Icon name="send" size={18} color={ui.onFill} />
                  )}
                </TouchableOpacity>
              </View>
            </CollapsibleSection>
          </>
        )}
      </ScrollView>
    </CitizenShell>
  );
}

const useStyles = themed((ui) => ({
  container: { paddingHorizontal: 20, paddingBottom: 48 },
  errBox: { marginBottom: 12 },
  errText: { color: ui.danger, fontSize: 16 },
  retry: { marginTop: 8, alignSelf: "flex-start" },
  retryText: { color: ui.accent, fontWeight: "600" },
  accordionOuter: { borderTopWidth: 1, borderTopColor: ui.border },
  accordionHeader: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 72, paddingVertical: 14 },
  accordionSummary: { fontSize: 16, color: ui.textSecondary, lineHeight: 23 },
  accordionBody: { paddingBottom: 24 },
  sectionHeaderText: { flex: 1 },
  sectionHeaderTitle: { fontSize: 24, lineHeight: 30, fontWeight: "700", color: ui.text },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: ui.borderStrong,
    marginVertical: 14 },
  subheading: { fontSize: 17, fontWeight: "700", color: ui.text, marginBottom: 8 },
  mergedDivider: { height: 24 },
  row: { flexDirection: "row", gap: 16, paddingVertical: 11, borderTopWidth: 1, borderTopColor: ui.border },
  rowLabel: { fontSize: 16, lineHeight: 23, color: ui.textSecondary, flex: 2 },
  rowValue: { fontSize: 16, lineHeight: 23, color: ui.text, fontWeight: "600", flex: 3 },
  bodyText: { fontSize: 16, color: ui.text, lineHeight: 23, marginBottom: 8 },
  coords: {
    fontSize: 14,
    color: ui.textSecondary,
    marginBottom: 12 },
  mapContainer: { height: 200, marginBottom: 12 },
  map: { flex: 1 },
  description: { fontSize: 17, color: ui.text, lineHeight: 26 },
  muted: { fontSize: 16, color: ui.textTertiary },
  previewCard: {
    marginBottom: 16,
    paddingBottom: 4 },
  previewFileName: { fontSize: 15, fontWeight: "700", color: ui.text },
  previewMeta: { fontSize: 13, color: ui.textSecondary, marginTop: 4, marginBottom: 8 },
  imagePreview: {
    width: "100%",
    height: 200,
    backgroundColor: ui.surfaceFaint },
  videoPreview: {
    width: "100%",
    height: 220,
    backgroundColor: ui.fill },
  audioBtn: { backgroundColor: ui.surfaceFaint, paddingHorizontal: 16, minHeight: 52, flexDirection: "row", alignItems: "center", gap: 12 },
  audioBtnText: { color: ui.accent, fontSize: 16, fontWeight: "600" },
  openBtn: { backgroundColor: ui.surfaceFaint, paddingHorizontal: 16, minHeight: 48, justifyContent: "center", alignSelf: "flex-start" },
  openBtnText: { color: ui.text, fontSize: 15, fontWeight: "600" },
  investigationSubLabel: { fontSize: 17, fontWeight: "700", color: ui.text, marginBottom: 8 },
  tagsWrap: { gap: 4 },
  tagChip: {},
  tagText: { fontSize: 16, color: ui.text, lineHeight: 24 },
  noteCard: { borderLeftWidth: 4, borderLeftColor: ui.line, paddingLeft: 14, marginBottom: 18 },
  noteAuthor: { fontSize: 15, fontWeight: "700", color: ui.text },
  noteContent: { fontSize: 16, color: ui.text, marginTop: 8, lineHeight: 23 },
  noteMeta: { fontSize: 13, color: ui.textSecondary, marginTop: 10 },
  threadHint: { fontSize: 16, color: ui.textSecondary, marginBottom: 14, lineHeight: 23 },
  threadError: { fontSize: 14, color: ui.danger, marginBottom: 8 },
  threadList: { marginBottom: 12 },
  msgRow: { marginBottom: 8, flexDirection: "row" },
  msgRowYou: { justifyContent: "flex-end" },
  msgRowPolice: { justifyContent: "flex-start" },
  msgBubble: {
    maxWidth: "88%",
    paddingHorizontal: 12,
    paddingVertical: 10 },
  msgBubbleYou: { backgroundColor: ui.accentSoft },
  msgBubblePolice: { backgroundColor: ui.surfaceFaint },
  msgSender: { fontSize: 14, fontWeight: "700", color: ui.textSecondary, marginBottom: 4 },
  msgBody: { fontSize: 16, color: ui.text, lineHeight: 23 },
  msgTime: { fontSize: 13, color: ui.textTertiary, marginTop: 6 },
  threadComposer: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  threadInput: { flex: 1, minHeight: 52, maxHeight: 120, backgroundColor: ui.surfaceFaint, borderBottomWidth: 2, borderBottomColor: ui.borderStrong, paddingHorizontal: 14, paddingVertical: 14, fontSize: 17, color: ui.text },
  threadSendBtn: { width: 52, height: 52, backgroundColor: ui.fill, alignItems: "center", justifyContent: "center" },
  threadSendBtnDisabled: { opacity: 0.6 },
  socialActionRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
    marginBottom: 4 },
  voteBtn: { flex: 1, flexDirection: "row", alignItems: "center", backgroundColor: ui.surfaceFaint, paddingHorizontal: 18, minHeight: 56, gap: 12 },
  voteBtnActive: { backgroundColor: ui.fill },
  voteBtnActiveDown: { backgroundColor: ui.sos },
  voteBtnText: { fontSize: 18, fontWeight: "700", color: ui.text },
  voteBtnTextActive: {
    color: ui.onFill },
  commentComposer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    marginBottom: 16 },
  commentInput: { flex: 1, minHeight: 52, maxHeight: 120, backgroundColor: ui.surfaceFaint, borderBottomWidth: 2, borderBottomColor: ui.borderStrong, paddingHorizontal: 14, paddingVertical: 14, fontSize: 17, color: ui.text },
  commentSendBtn: { width: 52, height: 52, backgroundColor: ui.fill, alignItems: "center", justifyContent: "center" },
  commentSendBtnDisabled: { backgroundColor: ui.fillDisabled },
  commentList: {
    marginTop: 4 },
  commentCard: { borderTopWidth: 1, borderTopColor: ui.border, paddingVertical: 14 },
  commentHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8 },
  commentAvatar: { width: 36, height: 36 },
  commentAvatarPlaceholder: { width: 36, height: 36, backgroundColor: ui.fillAlt, alignItems: "center", justifyContent: "center" },
  commentAvatarText: { fontSize: 17, fontWeight: "700", color: ui.onFill },
  commentUser: {
    fontSize: 15,
    fontWeight: "700",
    color: ui.text },
  commentDate: {
    fontSize: 13,
    color: ui.textTertiary },
  commentContent: {
    fontSize: 16,
    color: ui.text,
    lineHeight: 23 },
  noComments: { fontSize: 16, color: ui.textSecondary } }));
