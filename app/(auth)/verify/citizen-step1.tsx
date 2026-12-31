import { View, TouchableOpacity, ScrollView, Alert, Image } from "react-native";
import { Slab } from "../../../src/components/common/Slab";
import { ReportProgress } from "../../../src/report/ReportProgress";
import { ReportScreenHeader } from "../../../src/components/report/ReportScreenHeader";
import { Text, TextInput } from "../../../src/components/common/Text";
import { CrimeBookLoader } from "../../../src/components/common/CrimeBookLoader";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { useVerificationDraft } from "../../../src/verification/VerificationDraftContext";
import type { IdDocumentType } from "../../../src/auth/types";
import { uploadCrimeMediaFile } from "../../../src/auth/api";
import { Icon } from "../../../src/components/common/Icon";
import { themed } from "../../../src/theme/themed";
import { useTheme } from "../../../src/theme/ThemeContext";
import { HEADING_FONT } from "../../../src/theme/fonts";

const DOC_TYPES: { key: IdDocumentType; label: string }[] = [
  { key: "national_id", label: "National ID" },
  { key: "passport", label: "Passport" },
  { key: "drivers_license", label: "Driver's license" },
];

export default function CitizenStep1() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const router = useRouter();
  const { draft, setDraft } = useVerificationDraft();
  const [uploading, setUploading] = useState(false);

  const pickIdDocument = async () => {
    const lib = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!lib.granted) {
      Alert.alert("Permission needed", "Photo library access is required to upload your ID.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.9 });
    if (result.canceled || !result.assets[0]) return;

    setUploading(true);
    try {
      const asset = result.assets[0];
      const name = asset.fileName ?? `id_${Date.now()}.jpg`;
      const mime = asset.mimeType ?? "image/jpeg";
      const uploaded = await uploadCrimeMediaFile({
        uri: asset.uri,
        name,
        mimeType: mime,
        folder: "verification" });
      setDraft((d) => ({ ...d, idDocumentUrl: uploaded.url }));
    } catch (e) {
      Alert.alert("Upload failed", e instanceof Error ? e.message : "Try again.");
    } finally {
      setUploading(false);
    }
  };

  const onContinue = () => {
    if (!draft.fullName.trim() || !draft.idNumber.trim()) {
      Alert.alert("Missing info", "Please enter your full name and ID number.");
      return;
    }
    if (!draft.idDocumentUrl) {
      Alert.alert("ID photo", "Please upload a photo of your government ID.");
      return;
    }
    router.push("/(auth)/verify/citizen-step2");
  };

  return (
    <View style={styles.wrapper}>
      <StatusBar style="auto" />
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <ReportScreenHeader step={1} totalSteps={3} title="Verify who you are" />
        <ReportProgress currentStep={1} totalSteps={3} />

                <Text style={styles.sectionTitle}>Government-issued ID</Text>
        <Text style={styles.sectionDesc}>Pick your ID and type the details as they appear on it.</Text>

        <Text style={styles.fieldLabel}>ID type</Text>
        <View style={styles.chipRow}>
          {DOC_TYPES.map(({ key, label }) => {
            const on = draft.idDocumentType === key;
            return (
              <TouchableOpacity
                key={key}
                style={[styles.chip, on && styles.chipOn]}
                onPress={() => setDraft((d) => ({ ...d, idDocumentType: key }))}
              >
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          style={styles.uploadBox}
          onPress={pickIdDocument}
          disabled={uploading}
          activeOpacity={0.85}
        >
          {uploading ? (
            <CrimeBookLoader size="large" />
          ) : draft.idDocumentUrl ? (
            <>
              <Image source={{ uri: draft.idDocumentUrl }} style={styles.idPreview} />
              <Text style={styles.uploadText}>Tap to replace</Text>
            </>
          ) : (
            <>
              <Icon name="attach" size={28} color={ui.accent} style={styles.uploadIcon} />
              <Text style={styles.uploadText}>Tap to upload ID photo</Text>
              <Text style={styles.uploadHint}>Show the whole document in one clear photo</Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.fieldLabel}>Full name</Text>
        <TextInput
          style={styles.input}
          placeholder="As shown on ID"
          placeholderTextColor={ui.textTertiary}
          value={draft.fullName}
          onChangeText={(fullName) => setDraft((d) => ({ ...d, fullName }))}
        />

        <Text style={styles.fieldLabel}>ID number</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter ID number"
          placeholderTextColor={ui.textTertiary}
          value={draft.idNumber}
          onChangeText={(idNumber) => setDraft((d) => ({ ...d, idNumber }))}
        />

        <Slab label="Continue" trailing="arrow-forward" onPress={onContinue} />
      </ScrollView>
    </View>
  );
}

const useStyles = themed((ui) => ({
  wrapper: { flex: 1, backgroundColor: ui.bg },
  container: { paddingHorizontal: 20, paddingTop: 52, paddingBottom: 40 },
  sectionTitle: { fontSize: 24, lineHeight: 30, fontFamily: HEADING_FONT, color: ui.text, marginTop: 20, marginBottom: 6 },
  sectionDesc: { fontSize: 16, color: ui.textSecondary, lineHeight: 24, marginBottom: 18 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  chip: { paddingHorizontal: 14, minHeight: 44, justifyContent: "center", backgroundColor: ui.surfaceFaint },
  chipOn: { backgroundColor: ui.fill },
  chipText: { fontSize: 16, color: ui.text, fontWeight: "600" },
  chipTextOn: { color: ui.onFill },
  uploadBox: { paddingVertical: 28, paddingHorizontal: 18, marginBottom: 20, backgroundColor: ui.accentSoft },
  uploadIcon: { marginBottom: 8 },
  uploadText: { fontSize: 18, fontWeight: "700", color: ui.text },
  uploadHint: { fontSize: 15, color: ui.textSecondary, marginTop: 2 },
  idPreview: {
    width: "100%",
    height: 160,
    marginBottom: 8,
    resizeMode: "cover" },
  fieldLabel: { fontSize: 16, fontWeight: "600", color: ui.text, marginBottom: 6 },
  input: { backgroundColor: ui.surfaceFaint, borderBottomWidth: 2, borderBottomColor: ui.borderStrong, paddingHorizontal: 14, paddingVertical: 14, minHeight: 52, fontSize: 17, color: ui.text, marginBottom: 16 },
 }));
