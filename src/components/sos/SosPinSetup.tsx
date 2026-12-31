/**
 * SosPinSetup — Safety PIN and Duress PIN configuration flow.
 *
 * Flow:
 *  Step 1: Enter cancellation PIN → confirm cancellation PIN
 *  Step 2: Enter duress PIN → confirm duress PIN
 *  Step 3: Submit → saved
 */

import React, { useState } from "react";
import { View } from "react-native";
import { Text } from "../common/Text";
import { CrimeBookLoader } from "../../../src/components/common/CrimeBookLoader";
import { PinKeypad } from "./PinKeypad";
import { setSosPins } from "../../auth/api";
import { ReportProgress } from "../../report/ReportProgress";
import { themed } from "../../theme/themed";
import { useTheme } from "../../theme/ThemeContext";
import { HEADING_FONT } from "../../theme/fonts";

type Step =
  | "cancel_enter"
  | "cancel_confirm"
  | "duress_enter"
  | "duress_confirm"
  | "saving"
  | "done";

interface SosPinSetupProps {
  onComplete: () => void;
}

export function SosPinSetup({ onComplete }: SosPinSetupProps) {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const [step, setStep] = useState<Step>("cancel_enter");
  const [cancellationPin, setCancellationPin] = useState("");
  const [duressPin, setDuressPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleCancelEnter = (pin: string) => {
    setCancellationPin(pin);
    setError(null);
    setStep("cancel_confirm");
  };

  const handleCancelConfirm = (pin: string) => {
    if (pin !== cancellationPin) {
      setError("PINs don't match. Try again.");
      setStep("cancel_enter");
      setCancellationPin("");
      return;
    }
    setError(null);
    setStep("duress_enter");
  };

  const handleDuressEnter = (pin: string) => {
    if (pin === cancellationPin) {
      setError("Duress PIN must be different from cancellation PIN.");
      setStep("duress_enter");
      return;
    }
    setDuressPin(pin);
    setError(null);
    setStep("duress_confirm");
  };

  const handleDuressConfirm = async (pin: string) => {
    if (pin !== duressPin) {
      setError("Duress PINs don't match. Try again.");
      setStep("duress_enter");
      setDuressPin("");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await setSosPins({ cancellationPin, duressPin });
      setStep("done");
      setTimeout(onComplete, 1200);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save PINs. Try again.");
      setStep("cancel_enter");
      setCancellationPin("");
      setDuressPin("");
    } finally {
      setSaving(false);
    }
  };

  if (step === "done") {
    return (
      <View style={styles.doneBox}>
                <Text style={styles.doneTitle}>Your codes are set</Text>
        <Text style={styles.doneSub}>You can change them here at any time.</Text>
      </View>
    );
  }

  if (saving) {
    return (
      <View style={styles.doneBox}>
        <CrimeBookLoader size="large" ballColor={ui.accent} />
        <Text style={styles.doneSub}>Saving PINs…</Text>
      </View>
    );
  }

  const configs: Record<Step, { title: string; subtitle: string } | null> = {
    cancel_enter: {
      title: "Choose a Safety PIN",
      subtitle: "You type this to end an SOS when you are safe." },
    cancel_confirm: {
      title: "Type it again",
      subtitle: "To make sure your Safety PIN is right." },
    duress_enter: {
      title: "Choose a duress code",
      subtitle:
        "Type this if someone forces you to end an SOS. It looks ended, but police still see where you are." },
    duress_confirm: {
      title: "Type it again",
      subtitle: "To make sure your duress code is right." },
    saving: null,
    done: null };

  const config = configs[step];
  const stepIndex =
    step === "cancel_enter"
      ? 1
      : step === "cancel_confirm"
      ? 2
      : step === "duress_enter"
      ? 3
      : step === "duress_confirm"
      ? 4
      : 0;

  return (
    <>
      <View style={{ marginBottom: 16 }}>
        <Text style={styles.setupBody}>
          You choose two codes. The Safety PIN ends an SOS. The duress code looks the same to anyone watching, but help keeps coming.
        </Text>
        <ReportProgress currentStep={stepIndex} totalSteps={4} />
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {config && (
        <PinKeypad
          key={step}
          visible
          title={config.title}
          subtitle={config.subtitle}
          onSubmit={
            step === "cancel_enter"
              ? handleCancelEnter
              : step === "cancel_confirm"
              ? handleCancelConfirm
              : step === "duress_enter"
              ? handleDuressEnter
              : handleDuressConfirm
          }
          resetKey={step}
          errorMessage={error}
        />
      )}
    </>
  );
}

const useStyles = themed((ui) => ({
  setupBody: { fontSize: 17, color: ui.text, lineHeight: 26, marginBottom: 20 },
  error: { color: ui.danger, fontSize: 16, fontWeight: "600", marginBottom: 8 },
  doneBox: { paddingVertical: 24, gap: 6 },
  doneTitle: { fontSize: 24, lineHeight: 30, fontFamily: HEADING_FONT, color: ui.text },
  doneSub: { fontSize: 17, color: ui.textSecondary } }));
