import { View, TouchableOpacity, ScrollView, Alert, Image } from "react-native";
import { Slab } from "../../src/components/common/Slab";
import { Text, TextInput } from "../../src/components/common/Text";
import { useRouter } from "expo-router";
import { useState } from "react";
import * as ImagePicker from "expo-image-picker";
import { SafeScreen } from "../../src/components/common/SafeScreen";
import { StatusBar } from "expo-status-bar";
import { Icon } from "../../src/components/common/Icon";
import { useReportDraft } from "../../src/report/ReportDraftContext";
import { ReportProgress } from "../../src/report/ReportProgress";
import { uploadCrimeMediaFile } from "../../src/auth/api";
import { ReportScreenHeader } from "../../src/components/report/ReportScreenHeader";
import { ReportContinueButton } from "../../src/components/report/ReportContinueButton";
import { ReportFooter } from "../../src/components/report/ReportFooter";
import { useReportScreenLayout } from "../../src/report/reportScreenLayout";
import { themed } from "../../src/theme/themed";
import { useTheme } from "../../src/theme/ThemeContext";

const MAX_FILES = 8;

export default function ReportStep5() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const router = useRouter();
  const layout = useReportScreenLayout();
  const { draft, updateDraft, setDraft } = useReportDraft();
  const [note, setNote] = useState(draft.evidenceNote);
  const [busy, setBusy] = useState(false);

  const addFromPicker = async (mode: "camera" | "library") => {
    if (draft.media.length >= MAX_FILES) {
      Alert.alert("Limit reached", `You can attach up to ${MAX_FILES} files.`);
      return;
    }

    if (mode === "camera") {
      const cam = await ImagePicker.requestCameraPermissionsAsync();
      if (!cam.granted) {
        Alert.alert("Permission needed", "Camera access is required to take a photo.");
        return;
      }
    } else {
      const lib = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!lib.granted) {
        Alert.alert("Permission needed", "Photo library access is required to pick files.");
        return;
      }
    }

    setBusy(true);
    try {
      const result =
        mode === "camera"
          ? await ImagePicker.launchCameraAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.All,
            quality: 0.85,
            videoMaxDuration: 120 })
          : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.All,
            quality: 0.85,
            allowsMultipleSelection: true,
            selectionLimit: MAX_FILES - draft.media.length,
            videoMaxDuration: 120 });

      if (result.canceled || !result.assets?.length) return;

      let count = draft.media.length;
      for (const asset of result.assets) {
        if (count >= MAX_FILES) break;
        const isVideo = asset.type === "video";
        const name =
          asset.fileName ?? (isVideo ? `video_${Date.now()}.mp4` : `photo_${Date.now()}.jpg`);
        const mime = asset.mimeType ?? (isVideo ? "video/mp4" : "image/jpeg");
        const uploaded = await uploadCrimeMediaFile({
          uri: asset.uri,
          name,
          mimeType: mime,
          folder: "reports" });
        setDraft((d) => ({ ...d, media: [...d.media, uploaded] }));
        count += 1;
      }
    } catch (e) {
      Alert.alert("Upload failed", e instanceof Error ? e.message : "Try again.");
    } finally {
      setBusy(false);
    }
  };

  const removeAt = (index: number) => {
    setDraft((d) => ({
      ...d,
      media: d.media.filter((_, i) => i !== index) }));
  };

  return (
    <SafeScreen hasFooter>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerStyle={layout.scrollContentStyle}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <ReportScreenHeader step={5} title="Add photos or video" />

        <ReportProgress currentStep={5} />
        <Text style={styles.sectionDesc}>
          You can skip this step.
        </Text>

        <View style={styles.uploadRow}>
          <Slab tall label="Take one now" icon="camera" onPress={() => addFromPicker("camera")} busy={busy} style={{ flex: 1 }} labelSize={20} />
          <Slab tall tone="quiet" label="Choose from phone" icon="images" onPress={() => addFromPicker("library")} busy={busy} style={{ flex: 1 }} labelSize={20} />
        </View>

        {draft.media.length > 0 && (
          <View style={styles.thumbRow}>
            {draft.media.map((m, i) => (
              <View key={`${m.path}-${i}`} style={styles.thumbWrap}>
                {m.mimeType.startsWith("video/") ? (
                  <View style={styles.videoPlaceholder}>
                    <Icon name="videocam" size={28} color={ui.onFill} />
                  </View>
                ) : (
                  <Image source={{ uri: m.url }} style={styles.thumb} />
                )}
                <TouchableOpacity style={styles.removeX} onPress={() => removeAt(i)} hitSlop={8}>
                  <Icon name="close" size={16} color={ui.onFill} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        <Text style={styles.fieldLabel}>What do they show?</Text>
        <TextInput
          style={styles.input}
          accessibilityLabel="What do they show?"
          value={note}
          onChangeText={setNote}
          multiline
        />

      </ScrollView>
      <ReportFooter>
        <ReportContinueButton
          onPress={() => {
            updateDraft({ evidenceNote: note.trim() });
            router.push("/(citizen)/report-step6");
          }}
        />
      </ReportFooter>
    </SafeScreen>
  );
}

const useStyles = themed((ui) => ({
  sectionDesc: { fontSize: 17, lineHeight: 25, color: ui.textSecondary, marginBottom: 20 },
  uploadRow: { flexDirection: "row", gap: 4, marginHorizontal: -20, marginBottom: 24 },
  thumbRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 16 },
  thumbWrap: { position: "relative" },
  thumb: { width: 88, height: 88, backgroundColor: ui.surfaceFaint },
  videoPlaceholder: { width: 88, height: 88, backgroundColor: ui.fill, justifyContent: "center", alignItems: "center" },
  removeX: { position: "absolute", top: 0, right: 0, width: 30, height: 30, backgroundColor: ui.fill, justifyContent: "center", alignItems: "center" },
  fieldLabel: { fontSize: 17, fontWeight: "700", color: ui.text, marginBottom: 8 },
  input: { backgroundColor: ui.surfaceFaint, borderBottomWidth: 2, borderBottomColor: ui.borderStrong, padding: 14, fontSize: 17, lineHeight: 25, color: ui.text, minHeight: 100, textAlignVertical: "top" } }));
