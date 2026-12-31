import { Alert } from "react-native";
import { AuthFrame } from "../../src/components/common/AuthFrame";
import { Field, TextLink } from "../../src/components/common/Field";
import { Slab } from "../../src/components/common/Slab";
import { useRouter } from "expo-router";
import { useState } from "react";
import { useAuth } from "../../src/auth/AuthContext";

export default function Signup() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignup = async () => {
    try {
      setLoading(true);
      await signUp({ name, email, password });
      router.push({
        pathname: "/(auth)/otp",
        params: { email, mode: "signup" },
      });
    } catch (error) {
      Alert.alert("Signup failed", error instanceof Error ? error.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthFrame title="Create an account">
      <Field label="Full name" value={name} onChangeText={setName} autoComplete="name" />
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
      <Slab label="Create account" trailing="arrow-forward" onPress={handleSignup} busy={loading} />
      <Slab label="Continue with Google" tone="quiet" onPress={() => {}} style={{ marginTop: 12 }} />
      <TextLink label="Already have an account? Log in" onPress={() => router.push("/(auth)/login")} />
    </AuthFrame>
  );
}
