import { Alert } from "react-native";
import { AuthFrame } from "../../src/components/common/AuthFrame";
import { Field, TextLink } from "../../src/components/common/Field";
import { Slab } from "../../src/components/common/Slab";
import { useRouter } from "expo-router";
import { useState } from "react";
import { useAuth } from "../../src/auth/AuthContext";

export default function Login() {
  const router = useRouter();
  const { signInPassword, requestOtpSignIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    try {
      setLoading(true);
      const result = await signInPassword({ email, password });
      if (result.requiresOtp) {
        router.push({
          pathname: "/(auth)/otp",
          params: { email: result.email, mode: "signup" },
        });
        return;
      }
      router.replace("/");
    } catch (error) {
      Alert.alert("Login failed", error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpLogin = async () => {
    try {
      await requestOtpSignIn({ email });
      router.push({
        pathname: "/(auth)/otp",
        params: { email, mode: "signin" },
      });
    } catch (error) {
      Alert.alert("Could not send OTP", error instanceof Error ? error.message : "Something went wrong");
    }
  };

  return (
    <AuthFrame title="Log in">
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" />
      <Slab label="Log in" trailing="arrow-forward" onPress={handleLogin} busy={loading} />
      <TextLink label="Email me a code instead" onPress={handleOtpLogin} />
      <TextLink label="Forgot password?" />
      <Slab label="Continue with Google" tone="quiet" onPress={() => {}} style={{ marginTop: 12 }} />
      <TextLink label="New here? Create an account" onPress={() => router.push("/(auth)/signup")} />
    </AuthFrame>
  );
}
