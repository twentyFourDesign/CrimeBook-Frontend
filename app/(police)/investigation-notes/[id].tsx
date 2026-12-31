import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Image, Linking, RefreshControl, ScrollView, TouchableOpacity, View } from "react-native";
import { Text } from "../../../src/components/common/Text";
import { CrimeBookLoader } from "../../../src/components/common/CrimeBookLoader";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Icon } from "../../../src/components/common/Icon";
import { Audio, ResizeMode, Video } from "expo-av";
import { PoliceShell } from "../../../src/components/police/PoliceShell";
import { fetchPoliceCaseTimeline } from "../../../src/auth/api";
import type { PoliceCaseTimelinePayload } from "../../../src/auth/types";
import { themed } from "../../../src/theme/themed";
import { useTheme } from "../../../src/theme/ThemeContext";
import { ProgressLine } from "../../../src/components/common/Line";
import { ScreenTitle } from "../../../src/components/common/ScreenTitle";
import { dateTime, sentenceCase } from "../../../src/constants/labels";
import { HEADING_FONT } from "../../../src/theme/fonts";

function isLikelyVideo(urlOrName: string) {
  return /\.(mp4|mov|webm|m4v)$/i.test(urlOrName);
}

function isLikelyImage(urlOrName: string) {
  return /\.(jpg|jpeg|png|webp|gif)$/i.test(urlOrName);
}

function isLikelyAudio(urlOrName: string) {
  return /\.(m4a|mp3|wav|aac|caf|3gp)$/i.test(urlOrName);
}

export default function InvestigationNotesScreen() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const caseId = Array.isArray(id) ? id[0] : id;
  const [timeline, setTimeline] = useState<PoliceCaseTimelinePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playingEvidenceId, setPlayingEvidenceId] = useState<string | null>(null);
  const audioRef = useRef<Audio.Sound | null>(null);

  const load = useCallback(async (mode?: "refresh") => {
    if (!caseId) return;
    setError(null);
    if (mode === "refresh") setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetchPoliceCaseTimeline(caseId);
      setTimeline(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load investigation timeline");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [caseId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    return () => {
      const snd = audioRef.current;
      audioRef.current = null;
      if (snd) {
        snd.unloadAsync().catch(() => null);
      }
    };
  }, []);

  const sortedEvidence = useMemo(() => timeline?.evidence ?? [], [timeline?.evidence]);

  const playPauseAudio = async (evidenceId: string, fileUrl: string) => {
    if (playingEvidenceId === evidenceId && audioRef.current) {
      await audioRef.current.pauseAsync().catch(() => null);
      setPlayingEvidenceId(null);
      return;
    }
    if (audioRef.current) {
      await audioRef.current.unloadAsync().catch(() => null);
      audioRef.current = null;
    }
    try {
      const { sound } = await Audio.Sound.createAsync({ uri: fileUrl }, { shouldPlay: true });
      audioRef.current = sound;
      setPlayingEvidenceId(evidenceId);
      sound.setOnPlaybackStatusUpdate((status) => {
        if (!status.isLoaded || status.didJustFinish) {
          setPlayingEvidenceId(null);
        }
      });
    } catch {
      setPlayingEvidenceId(null);
    }
  };

  return (
    <PoliceShell>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load("refresh")} />}
      >
        <ScreenTitle title="Everything on this case" back="/(police)/cases" />

        {loading ? (
          <View style={styles.center}>
            <CrimeBookLoader size="medium" />
          </View>
        ) : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        {!loading && timeline && (
          <>
            {timeline.caseStatusHistory && timeline.caseStatusHistory.length > 0 ? (
              <>
                <Text style={styles.section}>History</Text>
                <ProgressLine
                  stages={timeline.caseStatusHistory.map((h, i, all) => ({
                    label: sentenceCase(h.toStatus),
                    detail: dateTime(h.createdAt),
                    done: true,
                    current: i === all.length - 1,
                  }))}
                />
              </>
            ) : null}

            <Text style={styles.section}>Notes</Text>
            {timeline.notes.map((n) => (
              <View key={n.id} style={styles.card}>
                <Text style={styles.cardTitle}>{n.officerName}</Text>
                <Text style={styles.cardText}>{n.content}</Text>
                <Text style={styles.cardMeta}>
                  {sentenceCase(n.noteType)}, {dateTime(n.createdAt)}
                </Text>
              </View>
            ))}

            <Text style={styles.section}>Evidence</Text>
            {sortedEvidence.map((e) => {
              const target = `${e.fileName} ${e.fileUrl}`;
              const showImage = e.evidenceType === "PHOTO" || isLikelyImage(target);
              const showVideo = e.evidenceType === "VIDEO" || isLikelyVideo(target);
              const showAudio = e.evidenceType === "STATEMENT" || isLikelyAudio(target);

              return (
                <View key={e.id} style={styles.card}>
                  <Text style={styles.cardTitle}>{e.fileName}</Text>
                  <Text style={styles.cardMeta}>
                    {sentenceCase(e.evidenceType)}, {dateTime(e.capturedAt)}
                  </Text>

                  {showImage ? (
                    <Image source={{ uri: e.fileUrl }} style={styles.imagePreview} resizeMode="cover" />
                  ) : null}

                  {showVideo ? (
                    <Video
                      source={{ uri: e.fileUrl }}
                      style={styles.videoPreview}
                      useNativeControls
                      resizeMode={ResizeMode.COVER}
                    />
                  ) : null}

                  {showAudio ? (
                    <TouchableOpacity
                      style={styles.audioBtn}
                      activeOpacity={0.85}
                      onPress={() => playPauseAudio(e.id, e.fileUrl)}
                    >
                      <Icon
                        name={playingEvidenceId === e.id ? "pause-circle-outline" : "play-circle-outline"}
                        size={18}
                        color={ui.accent}
                      />
                      <Text style={styles.audioBtnText}>
                        {playingEvidenceId === e.id ? "Pause audio" : "Play audio"}
                      </Text>
                    </TouchableOpacity>
                  ) : null}

                  {!showImage && !showVideo && !showAudio ? (
                    <TouchableOpacity
                      style={styles.openBtn}
                      activeOpacity={0.85}
                      onPress={() => Linking.openURL(e.fileUrl).catch(() => null)}
                    >
                      <Text style={styles.openBtnText}>Open attachment</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              );
            })}

            <Text style={styles.section}>Suspects</Text>
            {timeline.suspects.map((s) => (
              <View key={s.id} style={styles.card}>
                <Text style={styles.cardTitle}>{s.alias || "Name not known"}</Text>
                <Text style={styles.cardText}>{s.description}</Text>
                <Text style={styles.cardMeta}>{dateTime(s.createdAt)}</Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </PoliceShell>
  );
}

const useStyles = themed((ui) => ({
  container: { paddingHorizontal: 20, paddingBottom: 40 },
  center: { paddingVertical: 24, alignItems: "center" },
  error: { color: ui.danger, fontSize: 15, marginBottom: 8 },
  section: { fontSize: 26, lineHeight: 32, fontFamily: HEADING_FONT, color: ui.text, marginTop: 28, marginBottom: 12 },
  card: { borderTopWidth: 1, borderTopColor: ui.border, paddingVertical: 16 },
  cardTitle: { fontSize: 18, lineHeight: 24, fontWeight: "700", color: ui.text },
  cardText: { fontSize: 17, lineHeight: 25, color: ui.text },
  cardMeta: { fontSize: 15, lineHeight: 22, color: ui.textSecondary, marginTop: 2 },
  imagePreview: { width: "100%", height: 200, marginTop: 10, backgroundColor: ui.surfaceFaint },
  videoPreview: {
    width: "100%",
    height: 190,
    marginTop: 10,
    backgroundColor: ui.fill },
  audioBtn: { marginTop: 10, backgroundColor: ui.surfaceFaint, paddingHorizontal: 14, minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10 },
  audioBtnText: { color: ui.accent, fontSize: 15, fontWeight: "600" },
  openBtn: { marginTop: 10, alignSelf: "flex-start", backgroundColor: ui.surfaceFaint, paddingHorizontal: 14, minHeight: 48, justifyContent: "center" },
  openBtnText: { color: ui.text, fontSize: 14, fontWeight: "600" } }));

