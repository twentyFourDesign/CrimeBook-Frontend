import { useCallback, useEffect, useState } from "react";
import { ScrollView } from "react-native";
import { Text } from "../../src/components/common/Text";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { CitizenShell } from "../../src/components/citizen/CitizenShell";
import { SosPinSetup } from "../../src/components/sos/SosPinSetup";
import { SosTrustedContactsSection } from "../../src/components/sos/SosTrustedContactsSection";
import { checkSosPinsSet } from "../../src/auth/api";
import { TextLink } from "../../src/components/common/Field";
import { ListState, ScreenTitle } from "../../src/components/common/ScreenTitle";
import { Slab } from "../../src/components/common/Slab";
import { themed } from "../../src/theme/themed";
import { useTheme } from "../../src/theme/ThemeContext";

export default function SosPinsSettingsScreen() {
  const styles = useStyles();
  const router = useRouter();
  const [pinsConfigured, setPinsConfigured] = useState<boolean | null>(null);
  const [showSetup, setShowSetup] = useState(false);
  const [setupKey, setSetupKey] = useState(0);

  const loadStatus = useCallback(async () => {
    try {
      const { pinsConfigured: configured } = await checkSosPinsSet();
      setPinsConfigured(configured);
      return configured;
    } catch {
      setPinsConfigured(false);
      return false;
    }
  }, []);

  useEffect(() => {
    loadStatus().then((configured) => {
      if (!configured) setShowSetup(true);
    });
  }, [loadStatus]);

  const startSetup = () => {
    setSetupKey((k) => k + 1);
    setShowSetup(true);
  };

  const handleComplete = async () => {
    setShowSetup(false);
    await loadStatus();
  };

  return (
    <CitizenShell>
      <StatusBar style="auto" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <ScreenTitle title="SOS settings" back="/(citizen)/profile" />

        {pinsConfigured === null ? (
          <ListState loading />
        ) : showSetup ? (
          <>
            <SosPinSetup key={setupKey} onComplete={handleComplete} />
            <TextLink label="Do this later" onPress={() => setShowSetup(false)} />
          </>
        ) : (
          <>
            <Text style={styles.body}>
              {pinsConfigured
                ? "Your Safety PIN and duress code are set."
                : "You need a Safety PIN and a duress code before you can start an SOS."}
            </Text>
            <Slab label={pinsConfigured ? "Change my codes" : "Choose my codes"} icon="key" trailing="arrow-forward" onPress={startSetup} />
            {!pinsConfigured ? <TextLink label="Back to SOS" onPress={() => router.push("/(citizen)/sos")} /> : null}
          </>
        )}

        {!showSetup ? <SosTrustedContactsSection /> : null}
      </ScrollView>
    </CitizenShell>
  );
}

const useStyles = themed((ui) => ({
  container: { paddingHorizontal: 20, paddingBottom: 40 },
  body: { fontSize: 18, lineHeight: 27, marginBottom: 18 },
 }));
