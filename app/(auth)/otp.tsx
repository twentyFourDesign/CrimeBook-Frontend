import { Alert } from "react-native";
import { AuthFrame } from "../../src/components/common/AuthFrame";
import { Field, TextLink } from "../../src/components/common/Field";
import { Slab } from "../../src/components/common/Slab";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { useAuth } from "../../src/auth/AuthContext";

type OtpMode = "signup" | "signin";

export default function OtpScreen() {
  const router = useRouter();
  const { email = "", mode = "signup" } = useLocalSearchParams<{ email?: string; mode?: OtpMode }>();
  const { verifySignUpOtp, verifyOtpSignIn, requestOtpSignIn, resendSignUpOtp } = useAuth();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const normalizedMode: OtpMode = mode === "signin" ? "signin" : "signup";

  const onVerify = async () => {
    if (code.length !== 6 || !email) {
      Alert.alert("Invalid OTP", "Please enter the 6-digit code.");
      return;
    }

    try {
      setLoading(true);
      if (normalizedMode === "signin") {
        await verifyOtpSignIn({ email, code });
        router.replace("/");
      } else {
        await verifySignUpOtp({ email, code });
        router.replace("/(auth)/choose-role");
      }
    } catch (error) {
      Alert.alert("Verification failed", error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const onResend = async () => {
    if (!email.trim()) {
      Alert.alert("Email missing", "Go back and enter your email again.");
      return;
    }
    try {
      setResending(true);
      if (normalizedMode === "signin") {
        await requestOtpSignIn({ email: email.trim() });
      } else {
        await resendSignUpOtp({ email: email.trim() });
      }
      Alert.alert("OTP sent", "Please check your email for the new code.");
    } catch (error) {
      Alert.alert("Could not resend", error instanceof Error ? error.message : "Try again in a moment.");
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthFrame title="Enter your code">
      <Field
        label={`We sent a 6-digit code to ${email}`}
        keyboardType="number-pad"
        maxLength={6}
        value={code}
        onChangeText={setCode}
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        style={{ fontSize: 26, letterSpacing: 6 }}
      />
      <Slab label="Continue" trailing="arrow-forward" onPress={onVerify} busy={loading} />
      <TextLink label={resending ? "Sending…" : "Send a new code"} onPress={onResend} disabled={resending} />
    </AuthFrame>
  );
}
