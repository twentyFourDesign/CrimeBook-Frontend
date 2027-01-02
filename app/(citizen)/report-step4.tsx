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

export default function ReportStep4() {
  const styles = useStyles();
  const router = useRouter();
  const layout = useReportScreenLayout();
  const { draft, updateDraft } = useReportDraft();
  const [description, setDescription] = useState(draft.description);
  const [anonymous, setAnonymous] = useState(draft.isAnonymous);

  return (
    <SafeScreen hasFooter>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerStyle={layout.scrollContentStyle}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <ReportScreenHeader step={4} title="What did you see?" />

        <ReportProgress currentStep={4} />
        <Text style={styles.sectionDesc}>Who was there, what they did, and where they went.</Text>

        <TextInput
          style={styles.textArea}
          accessibilityLabel="What did you see?"
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={6}
          textAlignVertical="top"
        />

        <Setting label="Leave my name out" detail="It will not show in the public feed" value={anonymous} onChange={setAnonymous} />

      </ScrollView>
      <ReportFooter>
        <ReportContinueButton
          disabled={!description.trim()}
          onPress={() => {
            if (!description.trim()) return;
            updateDraft({ description: description.trim(), isAnonymous: anonymous });
            router.push("/(citizen)/report-step5");
          }}
        />
      </ReportFooter>
    </SafeScreen>
  );
}

const useStyles = themed((ui) => ({
  sectionDesc: { fontSize: 17, lineHeight: 25, color: ui.textSecondary, marginBottom: 20 },
  textArea: { backgroundColor: ui.surfaceFaint, borderBottomWidth: 2, borderBottomColor: ui.borderStrong, padding: 16, fontSize: 18, lineHeight: 27, color: ui.text, minHeight: 220, marginBottom: 20 },
}));
