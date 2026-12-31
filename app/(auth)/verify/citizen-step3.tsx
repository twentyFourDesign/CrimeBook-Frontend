import { View, ScrollView, Alert } from "react-native";
import { Slab } from "../../../src/components/common/Slab";
import { ReportProgress } from "../../../src/report/ReportProgress";
import { ReportScreenHeader } from "../../../src/components/report/ReportScreenHeader";
import { Text } from "../../../src/components/common/Text";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useVerificationDraft } from "../../../src/verification/VerificationDraftContext";
import { useAuth } from "../../../src/auth/AuthContext";
import { themed } from "../../../src/theme/themed";
import { useTheme } from "../../../src/theme/ThemeContext";
import { HEADING_FONT } from "../../../src/theme/fonts";

export default function CitizenStep3() {
  const styles = useStyles();
  const router = useRouter();
  const { draft, submit, submitting, submitError } = useVerificationDraft();
  const { refreshUser } = useAuth();

  const onSubmit = async () => {
    if (!draft.fullName.trim() || !draft.idNumber.trim()) {
      Alert.alert("Missing info", "Go back and complete your ID details.");
      return;
    }
    if (!draft.street.trim() || !draft.city.trim() || !draft.zip.trim()) {
      Alert.alert("Missing address", "Go back and complete your address.");
      return;
    }
    try {
      await submit();
      await refreshUser();
      router.replace("/(auth)/verify/citizen-review");
    } catch (e) {
      Alert.alert("Could not submit", e instanceof Error ? e.message : "Please try again.");
    }
  };

  return (
    <View style={styles.wrapper}>
      <StatusBar style="auto" />
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <ReportScreenHeader step={3} totalSteps={3} title="Verify who you are" />
        <ReportProgress currentStep={3} totalSteps={3} />

                <Text style={styles.sectionTitle}>Check and send</Text>
        <Text style={styles.sectionDesc}>
          A reviewer checks your details. We will tell you when it is done.
        </Text>

        <Text style={styles.summaryLabel}>Name</Text>
        <Text style={styles.summaryLine}>{draft.fullName || "Not given"}</Text>
        <Text style={styles.summaryLabel}>Address</Text>
        <Text style={styles.summaryLine}>{[draft.street, draft.city, draft.zip].filter(Boolean).join(", ") || "Not given"}</Text>

        {submitError ? <Text style={styles.err}>{submitError}</Text> : null}

        <Slab label="Send for review" trailing="arrow-forward" onPress={onSubmit} busy={submitting} />
      </ScrollView>
    </View>
  );
}

const useStyles = themed((ui) => ({
  wrapper: { flex: 1, backgroundColor: ui.bg },
  container: { paddingHorizontal: 20, paddingTop: 52, paddingBottom: 40 },
  sectionTitle: { fontSize: 24, lineHeight: 30, fontFamily: HEADING_FONT, color: ui.text, marginTop: 20, marginBottom: 6 },
  sectionDesc: { fontSize: 16, color: ui.textSecondary, lineHeight: 24, marginBottom: 18 },
  summaryLine: { fontSize: 18, lineHeight: 26, fontWeight: "600", color: ui.text, marginBottom: 16 },
  summaryLabel: { fontSize: 15, color: ui.textSecondary },
  err: { color: ui.danger, fontSize: 15, marginBottom: 8 },
 }));
