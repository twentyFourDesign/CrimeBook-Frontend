import { View, ScrollView, Alert } from "react-native";
import { Slab } from "../../../src/components/common/Slab";
import { ReportProgress } from "../../../src/report/ReportProgress";
import { ReportScreenHeader } from "../../../src/components/report/ReportScreenHeader";
import { Text, TextInput } from "../../../src/components/common/Text";
import { useRouter } from "expo-router";
import { SafeScreen } from "../../../src/components/common/SafeScreen";
import { StatusBar } from "expo-status-bar";
import { useVerificationDraft } from "../../../src/verification/VerificationDraftContext";
import { themed } from "../../../src/theme/themed";
import { useTheme } from "../../../src/theme/ThemeContext";

export default function CitizenStep2() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const router = useRouter();
  const { draft, setDraft } = useVerificationDraft();

  const onContinue = () => {
    if (!draft.street.trim() || !draft.city.trim() || !draft.zip.trim()) {
      Alert.alert("Missing address", "Please enter street, city, and zip code.");
      return;
    }
    router.push("/(auth)/verify/citizen-step3");
  };

  return (
    <SafeScreen>
      <StatusBar style="auto" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <ReportScreenHeader step={2} totalSteps={3} title="Verify who you are" />
        <ReportProgress currentStep={2} totalSteps={3} />

                <Text style={styles.sectionTitle}>Your address</Text>
        <Text style={styles.sectionDesc}>Where you live now, or the address on your ID. It sets your local area in the app.</Text>

        <Text style={styles.fieldLabel}>Street address</Text>
        <TextInput
          style={styles.input}
          placeholder="12 Allen Avenue"
          placeholderTextColor={ui.textTertiary}
          value={draft.street}
          onChangeText={(street) => setDraft((d) => ({ ...d, street }))}
        />

        <View style={styles.row}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={styles.fieldLabel}>City</Text>
            <TextInput
              style={styles.input}
              placeholder="City"
              placeholderTextColor={ui.textTertiary}
              value={draft.city}
              onChangeText={(city) => setDraft((d) => ({ ...d, city }))}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.fieldLabel}>Postcode</Text>
            <TextInput
              style={styles.input}
              placeholder="100001"
              placeholderTextColor={ui.textTertiary}
              value={draft.zip}
              onChangeText={(zip) => setDraft((d) => ({ ...d, zip }))}
              keyboardType="numeric"
            />
          </View>
        </View>

        <Text style={styles.fieldLabel}>Phone (optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="+234 …"
          placeholderTextColor={ui.textTertiary}
          value={draft.phone}
          onChangeText={(phone) => setDraft((d) => ({ ...d, phone }))}
          keyboardType="phone-pad"
        />

        <Slab label="Continue" trailing="arrow-forward" onPress={onContinue} />
      </ScrollView>
    </SafeScreen>
  );
}

const useStyles = themed((ui) => ({
  container: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24 },
  sectionTitle: { fontSize: 24, lineHeight: 30, fontWeight: "700", color: ui.text, marginTop: 20, marginBottom: 6 },
  sectionDesc: { fontSize: 16, color: ui.textSecondary, lineHeight: 24, marginBottom: 18 },
  fieldLabel: { fontSize: 16, fontWeight: "600", color: ui.text, marginBottom: 6 },
  input: { backgroundColor: ui.surfaceFaint, borderBottomWidth: 2, borderBottomColor: ui.borderStrong, paddingHorizontal: 14, paddingVertical: 14, minHeight: 52, fontSize: 17, color: ui.text, marginBottom: 16 },
  row: { flexDirection: "row" },
}));
