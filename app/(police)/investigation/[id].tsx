import { useCallback, useEffect, useRef, useState } from "react";
import { StatusBar } from "expo-status-bar";
import {
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  View,
  Platform,
  Pressable,
  KeyboardAvoidingView,
} from "react-native";
import { Heading, Text, TextInput } from "../../../src/components/common/Text";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Field } from "../../../src/components/common/Field";
import { LinkRow } from "../../../src/components/common/LinkRow";
import { Section } from "../../../src/components/common/ProfileParts";
import { ListState, ScreenTitle } from "../../../src/components/common/ScreenTitle";
import { Slab } from "../../../src/components/common/Slab";
import { dateTime } from "../../../src/constants/labels";
import { Icon } from "../../../src/components/common/Icon";
import { Audio } from "expo-av";
import * as ImagePicker from "expo-image-picker";
import { PoliceShell } from "../../../src/components/police/PoliceShell";
import { addCaseEvidence, createPoliceCaseAppeal, fetchCaseMessages, fetchPoliceCase, fetchPoliceIncidentDetail, saveCaseNote, sendCaseMessage, updatePoliceCaseStatus, uploadCrimeMediaFile } from "../../../src/auth/api";
import type { ReportMessageItem } from "../../../src/auth/types";
import { themed } from "../../../src/theme/themed";
import { useTheme } from "../../../src/theme/ThemeContext";

function isPoliceSenderRole(role: string) {
  return role === "POLICE_OFFICER" || role === "POLICE_COMMAND";
}

const statusOptions = ["Responding", "On Scene", "Investigation"] as const;
const caseStatusOptions = ["Suspect Detailed", "Case Resolved"] as const;

function mapCaseStatusFromDb(status: string): {
  top: (typeof statusOptions)[number];
  bottom: (typeof caseStatusOptions)[number] | "";
} {
  switch (status) {
    case "RESPONDING":
      return { top: "Responding", bottom: "" };
    case "SUSPECT_DETAINED":
    case "SUSPECT_ARRESTED":
      return { top: "Investigation", bottom: "Suspect Detailed" };
    case "CLOSED":
    case "COLD_CASE":
      return { top: "Investigation", bottom: "Case Resolved" };
    case "INVESTIGATING":
      return { top: "Investigation", bottom: "" };
    case "OPEN":
      return { top: "On Scene", bottom: "" };
    default:
      return { top: "On Scene", bottom: "" };
  }
}

function mapUiToCaseStatus(
  top: (typeof statusOptions)[number],
  bottom: (typeof caseStatusOptions)[number] | ""
): string {
  if (bottom === "Case Resolved") return "CLOSED";
  if (bottom === "Suspect Detailed") return "SUSPECT_DETAINED";
  if (top === "Responding") return "RESPONDING";
  if (top === "On Scene") return "INVESTIGATING";
  return "INVESTIGATING";
}

const STATUS_LABELS: Record<(typeof statusOptions)[number] | (typeof caseStatusOptions)[number], string> = {
  Responding: "Responding",
  "On Scene": "On scene",
  Investigation: "Investigating",
  "Suspect Detailed": "Suspect detained",
  "Case Resolved": "Closed",
};

export default function InvestigationDetail() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const caseId = Array.isArray(id) ? id[0] : id;

  const [activeStatus, setActiveStatus] = useState<(typeof statusOptions)[number]>("On Scene");
  const [activeCaseStatus, setActiveCaseStatus] = useState<(typeof caseStatusOptions)[number] | "">("");
  const [notes, setNotes] = useState("");
  const [suspectTag, setSuspectTag] = useState("");
  const [saving, setSaving] = useState(false);
  const [savingTag, setSavingTag] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [caseLoading, setCaseLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);
  const [threadMessages, setThreadMessages] = useState<ReportMessageItem[]>([]);
  const [threadLoading, setThreadLoading] = useState(false);
  const [threadSending, setThreadSending] = useState(false);
  const [threadInput, setThreadInput] = useState("");
  const [threadError, setThreadError] = useState<string | null>(null);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const [linkedReportId, setLinkedReportId] = useState<string | null>(null);
  const [caseNumber, setCaseNumber] = useState("");

  const [appealOpen, setAppealOpen] = useState(false);
  const [appealTitle, setAppealTitle] = useState("");
  const [appealDescription, setAppealDescription] = useState("");
  const [appealRadiusKm, setAppealRadiusKm] = useState("5");
  const [appealSaving, setAppealSaving] = useState(false);

  const load = useCallback(
    async (mode?: "refresh") => {
      if (!caseId) return;
      if (mode === "refresh") setRefreshing(true);
      else setCaseLoading(true);
      try {
        const { case: c } = await fetchPoliceCase(caseId);
        setLinkedReportId(c.reportId);
        setCaseNumber(c.caseNumber || caseId.slice(-8).toUpperCase());
        const mapped = mapCaseStatusFromDb(c.status);
        setActiveStatus(mapped.top);
        setActiveCaseStatus(mapped.bottom);

        const { messages } = await fetchCaseMessages(caseId);
        setThreadMessages(messages);
      } catch (e) {
        console.error(e);
      } finally {
        setCaseLoading(false);
        setRefreshing(false);
      }
    },
    [caseId]
  );

  useEffect(() => {
    load();
  }, [load]);

  const handleOperationalStatusPress = async (s: (typeof statusOptions)[number]) => {
    if (!caseId || statusSaving) return;
    setActiveStatus(s);
    setActiveCaseStatus("");
    try {
      setStatusSaving(true);
      await updatePoliceCaseStatus(caseId, mapUiToCaseStatus(s, ""));
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Status update failed");
    } finally {
      setStatusSaving(false);
    }
  };

  const handleOutcomeStatusPress = async (s: (typeof caseStatusOptions)[number]) => {
    if (!caseId || statusSaving) return;
    setActiveCaseStatus(s);
    try {
      setStatusSaving(true);
      await updatePoliceCaseStatus(caseId, mapUiToCaseStatus(activeStatus, s));
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Status update failed");
    } finally {
      setStatusSaving(false);
    }
  };

  const submitAppeal = async () => {
    if (!caseId || !linkedReportId) return;
    if (!appealTitle.trim() || !appealDescription.trim()) {
      Alert.alert("Required", "Please fill title and description");
      return;
    }
    setAppealSaving(true);
    try {
      const { report } = await fetchPoliceIncidentDetail(linkedReportId);
      await createPoliceCaseAppeal(caseId, {
        title: appealTitle.trim(),
        description: appealDescription.trim(),
        latitude: report.latitude,
        longitude: report.longitude,
        radiusKm: Number(appealRadiusKm) || 5 });
      setAppealOpen(false);
      Alert.alert("Success", "Your appeal has been sent.");
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Failed to create appeal");
    } finally {
      setAppealSaving(false);
    }
  };

  const sendReporterMessage = async () => {
    const text = threadInput.trim();
    if (!text || !caseId || threadSending) return;
    setThreadSending(true);
    try {
      const { message } = await sendCaseMessage(caseId, text);
      setThreadMessages((prev) => [...prev, message]);
      setThreadInput("");
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Failed to send");
    } finally {
      setThreadSending(false);
    }
  };

  const handleQuickCapture = async (label: string) => {
    if (uploading) return;
    if (label === "Photo") {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return;
      const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 });
      if (res.canceled) return;
      await uploadEvidence(res.assets[0].uri, res.assets[0].mimeType || "image/jpeg", "field_photo.jpg");
    } else if (label === "Upload") {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], quality: 0.8 });
      if (res.canceled) return;
      await uploadEvidence(res.assets[0].uri, res.assets[0].mimeType || "image/jpeg", "uploaded_evidence");
    } else if (label === "Audio") {
      if (isRecordingAudio) {
        await stopRecording();
      } else {
        await startRecording();
      }
    }
  };

  const startRecording = async () => {
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) return;
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      recordingRef.current = recording;
      setIsRecordingAudio(true);
    } catch (e) {
      console.error(e);
    }
  };

  const stopRecording = async () => {
    const rec = recordingRef.current;
    recordingRef.current = null;
    setIsRecordingAudio(false);
    if (!rec) return;
    try {
      await rec.stopAndUnloadAsync();
      const uri = rec.getURI();
      if (uri) await uploadEvidence(uri, "audio/m4a", "audio_statement.m4a");
    } catch (e) {
      console.error(e);
    }
  };

  const uploadEvidence = async (uri: string, mime: string, name: string) => {
    if (!caseId) return;
    setUploading(true);
    try {
      const uploaded = await uploadCrimeMediaFile({ uri, name, mimeType: mime, folder: "reports" });
      await addCaseEvidence({
        caseId,
        fileUrl: uploaded.url,
        fileName: uploaded.fileName,
        fileSizeBytes: uploaded.fileSizeBytes,
        evidenceType: mime.startsWith("image") ? "PHOTO" : "OTHER" });
      Alert.alert("Success", "Evidence recorded.");
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const saveNote = async () => {
    if (!caseId || !notes.trim() || saving) return;
    setSaving(true);
    try {
      await saveCaseNote(caseId, notes.trim());
      setNotes("");
      Alert.alert("Saved", "Your note is on the case.");
    } catch {
      Alert.alert("Could not save the note", "Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const stops = [...statusOptions, ...caseStatusOptions];
  const reached = stops.indexOf(activeCaseStatus || activeStatus);

  return (
    <PoliceShell>
      <StatusBar style="auto" />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load("refresh")} tintColor={ui.accent} />}
        >
          <ScreenTitle title={caseNumber ? `Case ${caseNumber}` : "Case"} back="/(police)/cases" />
          {caseLoading && !refreshing ? (
            <ListState loading />
          ) : (
            <>
              <View accessibilityRole="radiogroup">
                {stops.map((s, i) => (
                  <Pressable
                    key={s}
                    onPress={() => (i < statusOptions.length ? handleOperationalStatusPress(statusOptions[i]) : handleOutcomeStatusPress(caseStatusOptions[i - statusOptions.length]))}
                    disabled={statusSaving}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: i === reached, busy: statusSaving }}
                    style={({ pressed }) => [styles.stage, pressed && { opacity: 0.6 }]}
                  >
                    {i < stops.length - 1 ? <View style={[styles.rail, i < reached && { backgroundColor: ui.line }]} /> : null}
                    <View style={[styles.stop, i <= reached && { borderColor: ui.line, backgroundColor: ui.line }]}>
                      {i === reached ? <Icon name="checkmark" size={16} color={ui.onLine} /> : null}
                    </View>
                    <Text style={[styles.stageText, i > reached && { color: ui.textSecondary }, i === reached && { fontWeight: "700" }]}>{STATUS_LABELS[s]}</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.hint}>Tap a stage to move the case there.</Text>

              <View style={styles.capture}>
                <Slab tall label="Photo" icon="camera" onPress={() => handleQuickCapture("Photo")} disabled={uploading} style={{ flex: 1 }} labelSize={19} />
                <Slab tall label={isRecordingAudio ? "Stop" : "Record"} icon={isRecordingAudio ? "stop-circle" : "mic"} tone={isRecordingAudio ? "sos" : "navy"} onPress={() => handleQuickCapture("Audio")} disabled={uploading} style={{ flex: 1 }} labelSize={19} />
                <Slab tall label="Upload" icon="cloud-upload" onPress={() => handleQuickCapture("Upload")} busy={uploading} style={{ flex: 1 }} labelSize={19} />
              </View>

              <Section title="Add a note">
                <TextInput style={styles.note} accessibilityLabel="Note" placeholder="What you saw, who you spoke to" multiline value={notes} onChangeText={setNotes} />
                <Slab label="Save note" onPress={saveNote} busy={saving} disabled={!notes.trim()} />
              </Section>

              <Section title="Messages with the reporter">
                {threadMessages.length === 0 ? <Text style={styles.hint}>No messages yet.</Text> : null}
                {threadMessages.map((m) => {
                  const mine = isPoliceSenderRole(m.senderRole);
                  return (
                    <View key={m.id} style={[styles.message, mine && styles.mine]}>
                      <Text style={styles.sender}>{mine ? "You" : m.senderName}</Text>
                      <Text style={styles.messageText}>{m.body}</Text>
                      <Text style={styles.sent}>{dateTime(m.createdAt)}</Text>
                    </View>
                  );
                })}
                <View style={{ flexDirection: "row", gap: 4, alignItems: "flex-end", marginTop: 8 }}>
                  <TextInput style={styles.reply} accessibilityLabel="Message" placeholder="Write a message" value={threadInput} onChangeText={setThreadInput} multiline />
                  <Pressable
                    style={[styles.send, !threadInput.trim() && { backgroundColor: ui.fillDisabled }]}
                    onPress={sendReporterMessage}
                    disabled={!threadInput.trim() || threadSending}
                    accessibilityRole="button"
                    accessibilityLabel="Send message"
                  >
                    <Icon name="send" size={20} color={ui.onFill} />
                  </Pressable>
                </View>
              </Section>

              <View style={{ marginTop: 32 }}>
                <LinkRow icon="megaphone" title="Ask the public for help" detail="Sends an appeal to people near the scene" onPress={() => setAppealOpen(true)} />
                <LinkRow
                  icon="journal"
                  title="Everything on this case"
                  detail="Notes, evidence, suspects and history"
                  onPress={() => caseId && router.push({ pathname: "/(police)/investigation-notes/[id]", params: { id: caseId } })}
                />
              </View>
            </>
          )}
        </ScrollView>

        <Modal visible={appealOpen} transparent animationType="slide" onRequestClose={() => setAppealOpen(false)}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.scrim}>
            <ScrollView style={styles.sheet} contentContainerStyle={{ padding: 24, paddingBottom: 36 }} keyboardShouldPersistTaps="handled">
              <Heading size={28} style={{ marginBottom: 18 }}>Ask the public for help</Heading>
              <Field label="Title" value={appealTitle} onChangeText={setAppealTitle} placeholder="Did you see a red motorcycle?" />
              <Field label="What should people tell you?" value={appealDescription} onChangeText={setAppealDescription} multiline />
              <View style={{ flexDirection: "row", gap: 4 }}>
                <Slab label="Cancel" tone="quiet" onPress={() => setAppealOpen(false)} style={{ flex: 1 }} />
                <Slab label="Send appeal" onPress={submitAppeal} busy={appealSaving} style={{ flex: 2 }} />
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </Modal>
      </KeyboardAvoidingView>
    </PoliceShell>
  );
}

const useStyles = themed((ui) => ({
  stage: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 48 },
  rail: { position: "absolute", left: 12, top: 24, height: 48, width: 4, backgroundColor: ui.border },
  stop: { width: 28, height: 28, borderRadius: 14, borderWidth: 4, borderColor: ui.borderStrong, backgroundColor: ui.bg, alignItems: "center", justifyContent: "center" },
  stageText: { fontSize: 18, lineHeight: 25, fontWeight: "500" },
  hint: { fontSize: 16, lineHeight: 23, color: ui.textSecondary, marginTop: 6 },
  capture: { flexDirection: "row", gap: 4, marginHorizontal: -20, marginTop: 24 },
  note: { minHeight: 120, padding: 16, fontSize: 17, lineHeight: 25, textAlignVertical: "top", backgroundColor: ui.surfaceFaint, borderBottomWidth: 2, borderBottomColor: ui.borderStrong, color: ui.text, marginBottom: 12 },
  message: { alignSelf: "flex-start", maxWidth: "88%", padding: 14, marginBottom: 8, backgroundColor: ui.surfaceFaint },
  mine: { alignSelf: "flex-end", backgroundColor: ui.accentSoft },
  sender: { fontSize: 15, fontWeight: "700" },
  messageText: { fontSize: 17, lineHeight: 25 },
  sent: { fontSize: 14, color: ui.textSecondary, marginTop: 4 },
  reply: { flex: 1, minHeight: 52, maxHeight: 120, paddingHorizontal: 14, paddingVertical: 14, fontSize: 17, backgroundColor: ui.surfaceFaint, borderBottomWidth: 2, borderBottomColor: ui.borderStrong, color: ui.text },
  send: { width: 52, height: 52, alignItems: "center", justifyContent: "center", backgroundColor: ui.fill },
  scrim: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(4,24,47,0.6)" },
  sheet: { flexGrow: 0, backgroundColor: ui.bg },
}));
