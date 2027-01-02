import { TouchableOpacity, ScrollView, Alert } from "react-native";
import { ScreenTitle } from "../../../src/components/common/ScreenTitle";
import { Slab } from "../../../src/components/common/Slab";
import { Text, TextInput } from "../../../src/components/common/Text";
import { CrimeBookLoader } from "../../../src/components/common/CrimeBookLoader";
import { useRouter } from "expo-router";
import { SafeScreen } from "../../../src/components/common/SafeScreen";
import { StatusBar } from "expo-status-bar";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { uploadCrimeMediaFile, submitPoliceApplication } from "../../../src/auth/api";
import { useAuth } from "../../../src/auth/AuthContext";
import { Icon } from "../../../src/components/common/Icon";
import { themed } from "../../../src/theme/themed";
import { useTheme } from "../../../src/theme/ThemeContext";

export default function PoliceStep1() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [badgeNumber, setBadgeNumber] = useState("");
  const [rank, setRank] = useState("");
  const [department, setDepartment] = useState("");
  const [precinct, setPrecinct] = useState("");
  const [unitCode, setUnitCode] = useState("");
  const [idDocumentUrl, setIdDocumentUrl] = useState<string | undefined>();
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const pickDoc = async () => {
    const lib = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!lib.granted) {
      Alert.alert("Permission needed", "Photo library access is required to upload a document.");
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
      const name = asset.fileName ?? `police_id_${Date.now()}.jpg`;
      const mime = asset.mimeType ?? "image/jpeg";
      const uploaded = await uploadCrimeMediaFile({
        uri: asset.uri,
        name,
        mimeType: mime,
        folder: "verification" });
      setIdDocumentUrl(uploaded.url);
    } catch (e) {
      Alert.alert("Upload failed", e instanceof Error ? e.message : "Try again.");
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async () => {
    if (!badgeNumber.trim() || !rank.trim() || !department.trim() || !precinct.trim()) {
      Alert.alert("Missing info", "Please fill badge number, rank, department, and precinct.");
      return;
    }
    try {
      setSubmitting(true);
      await submitPoliceApplication({
        badgeNumber: badgeNumber.trim(),
        rank: rank.trim(),
        department: department.trim(),
        precinct: precinct.trim(),
        unitCode: unitCode.trim() || undefined,
        idDocumentUrl });
      await refreshUser();
      router.replace("/(auth)/verify/police-review");
    } catch (e) {
      Alert.alert("Submit failed", e instanceof Error ? e.message : "Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeScreen>
      <StatusBar style="auto" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <ScreenTitle title="Join as an officer" subtitle="An administrator checks your application before you can use the officer side of the app." back />

        <Text style={styles.label}>Badge number</Text>
        <TextInput
          style={styles.input}
          value={badgeNumber}
          onChangeText={setBadgeNumber}
          placeholder="e.g. 4521"
          placeholderTextColor={ui.textTertiary}
          autoCapitalize="characters"
        />

        <Text style={styles.label}>Rank / title</Text>
        <TextInput style={styles.input} value={rank} onChangeText={setRank} placeholder="e.g. Sergeant" placeholderTextColor={ui.textTertiary} />

        <Text style={styles.label}>Department</Text>
        <TextInput style={styles.input} value={department} onChangeText={setDepartment} placeholder="e.g. City PD" placeholderTextColor={ui.textTertiary} />

        <Text style={styles.label}>Precinct / station</Text>
        <TextInput style={styles.input} value={precinct} onChangeText={setPrecinct} placeholder="e.g. North division" placeholderTextColor={ui.textTertiary} />

        <Text style={styles.label}>Unit code (optional)</Text>
        <TextInput style={styles.input} value={unitCode} onChangeText={setUnitCode} placeholder="e.g. K-9" placeholderTextColor={ui.textTertiary} />

        <Text style={styles.label}>ID or commission card (optional)</Text>
        <TouchableOpacity style={styles.uploadBtn} onPress={pickDoc} disabled={uploading}>
          {uploading ? (
            <CrimeBookLoader size="medium" />
          ) : (
            <Text style={styles.uploadText}>
              {idDocumentUrl ? "Document attached " : "Upload image"}
              {idDocumentUrl ? <Icon name="checkmark" size={14} /> : null}
            </Text>
          )}
        </TouchableOpacity>

        <Slab label="Send application" trailing="arrow-forward" onPress={onSubmit} busy={submitting} style={{ marginTop: 28 }} />
      </ScrollView>
    </SafeScreen>
  );
}

const useStyles = themed((ui) => ({
  container: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 },
  label: { fontSize: 16, fontWeight: "600", color: ui.text, marginBottom: 6 },
  input: { backgroundColor: ui.surfaceFaint, borderBottomWidth: 2, borderBottomColor: ui.borderStrong, paddingHorizontal: 14, paddingVertical: 14, minHeight: 52, fontSize: 17, color: ui.text, marginBottom: 16 },
  uploadBtn: { backgroundColor: ui.accentSoft, paddingHorizontal: 18, minHeight: 60, justifyContent: "center" },
  uploadText: { fontSize: 16, color: ui.accent, fontWeight: "600" },
 }));
