import { ScrollView } from "react-native";
import { Text, TextInput } from "../../src/components/common/Text";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Setting } from "../../src/components/common/ProfileParts";
import { SafeScreen } from "../../src/components/common/SafeScreen";
import { StatusBar } from "expo-status-bar";
import { useReportDraft } from "../../src/report/ReportDraftContext";
import { ReportProgress } from "../../src/report/ReportProgress";
import { ReportScreenHeader } from "../../src/components/report/ReportScreenHeader";
import { ReportContinueButton } from "../../src/components/report/ReportContinueButton";
import { ReportFooter } from "../../src/components/report/ReportFooter";
import { useReportScreenLayout } from "../../src/report/reportScreenLayout";
import { themed } from "../../src/theme/themed";
import { useTheme } from "../../src/theme/ThemeContext";

export default function ReportStep2() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const router = useRouter();
  const layout = useReportScreenLayout();
  const { draft, updateDraft } = useReportDraft();
  const [happeningNow, setHappeningNow] = useState(draft.isHappeningNow);
  const [manualWhen, setManualWhen] = useState("");

  const onContinue = () => {
    if (happeningNow) {
      updateDraft({ isHappeningNow: true, incidentTimeIso: new Date().toISOString() });
    } else {
      const parsed = Date.parse(manualWhen.trim());
      const iso = Number.isNaN(parsed)
        ? new Date().toISOString()
        : new Date(parsed).toISOString();
      updateDraft({ isHappeningNow: false, incidentTimeIso: iso });
    }
    router.push("/(citizen)/report-step3");
  };

  return (
    <SafeScreen hasFooter>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerStyle={layout.scrollContentStyle}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <ReportScreenHeader step={2} title="When was it?" />

        <ReportProgress currentStep={2} />

        <Setting label="It is happening now" value={happeningNow} onChange={setHappeningNow} />

        {!happeningNow && (
          <>
            <Text style={styles.fieldLabel}>Roughly when</Text>
            <TextInput
              style={styles.input}
              placeholder="Yesterday 4pm"
              placeholderTextColor={ui.textTertiary}
              value={manualWhen}
              onChangeText={setManualWhen}
            />
          </>
        )}

      </ScrollView>
      <ReportFooter>
        <ReportContinueButton onPress={onContinue} />
      </ReportFooter>
    </SafeScreen>
  );
}

const useStyles = themed((ui) => ({
  fieldLabel: { fontSize: 17, fontWeight: "700", color: ui.text, marginTop: 20, marginBottom: 8 },
  input: { backgroundColor: ui.surfaceFaint, borderBottomWidth: 2, borderBottomColor: ui.borderStrong, paddingHorizontal: 14, paddingVertical: 14, minHeight: 52, fontSize: 17, color: ui.text, marginBottom: 16 },
}));
