import { Alert, BackHandler, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Heading, Text } from "../../src/components/common/Text";
import { Slab } from "../../src/components/common/Slab";
import { useRouter, useFocusEffect } from "expo-router";
import { ScreenBackButton } from "../../src/components/common/ScreenBackButton";
import { useCallback, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { useAuth } from "../../src/auth/AuthContext";
import { setOnboardingIntent } from "../../src/auth/api";
import type { OnboardingIntent } from "../../src/auth/types";
import { Icon, type IconName } from "../../src/components/common/Icon";
import { themed } from "../../src/theme/themed";
import { useTheme } from "../../src/theme/ThemeContext";

const roles = [
  {
    id: "citizen" as const,
    intent: "STANDARD_CITIZEN" as OnboardingIntent,
    title: "Citizen",
    subtitle: "Report crimes, follow your reports and use SOS.",
    icon: "person" as IconName, },
  {
    id: "verified_citizen" as const,
    intent: "VERIFIED_COMMUNITY" as OnboardingIntent,
    title: "Verified citizen",
    subtitle: "All of that, plus confirm other people's reports. We check your ID first.",
    icon: "checkmark-circle" as IconName, },
  {
    id: "police" as const,
    intent: "POLICE" as OnboardingIntent,
    title: "Police officer",
    subtitle: "Respond to incidents and run cases. An administrator approves you first.",
    icon: "shield" as IconName, },
];

export default function ChooseRole() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [selected, setSelected] = useState<(typeof roles)[number]["id"]>("verified_citizen");
  const [loading, setLoading] = useState(false);

  /** After OTP we `replace` here — no stack to pop; avoid unhandled GO_BACK (Android hardware back). */
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        if (router.canGoBack()) {
          router.back();
          return true;
        }
        router.replace("/(auth)/login");
        return true;
      });
      return () => sub.remove();
    }, [router])
  );

  const onContinue = async () => {
    const role = roles.find((r) => r.id === selected);
    if (!role) return;

    try {
      setLoading(true);
      await setOnboardingIntent(role.intent);
      await refreshUser();

      if (role.intent === "STANDARD_CITIZEN") {
        router.replace("/(citizen)/home");
      } else if (role.intent === "VERIFIED_COMMUNITY") {
        router.replace("/(auth)/verify/citizen-step1");
      } else {
        router.replace("/(auth)/verify/police-step1");
      }
    } catch (e) {
      Alert.alert("Could not save choice", e instanceof Error ? e.message : "Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: ui.bg }}
      contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 12, paddingBottom: insets.bottom }}
    >
      <StatusBar style="auto" />
      <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
        <ScreenBackButton fallbackHref="/(auth)/login" />
        <Heading size={36}>How will you use CrimeBook?</Heading>
      </View>

      <View style={{ flex: 1 }} accessibilityRole="radiogroup">
        {roles.map((role) => {
          const on = selected === role.id;
          return (
            <Pressable
              key={role.id}
              onPress={() => setSelected(role.id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={[styles.role, on && { backgroundColor: ui.fill }]}
            >
              <Icon name={role.icon} size={32} color={on ? ui.onFill : ui.accent} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.roleTitle, on && { color: ui.onFill }]}>{role.title}</Text>
                <Text style={[styles.roleText, on && { color: ui.onFill }]}>{role.subtitle}</Text>
              </View>
              {on ? <Icon name="checkmark" size={26} color={ui.onFill} /> : null}
            </Pressable>
          );
        })}
      </View>

      <View style={{ padding: 20 }}>
        <Slab label="Continue" trailing="arrow-forward" onPress={onContinue} busy={loading} />
      </View>
    </ScrollView>
  );
}

const useStyles = themed((ui) => ({
  role: { flexDirection: "row", alignItems: "flex-start", gap: 16, paddingHorizontal: 20, paddingVertical: 22, borderTopWidth: 1, borderTopColor: ui.border },
  roleTitle: { fontSize: 20, lineHeight: 26, fontWeight: "700", color: ui.text },
  roleText: { fontSize: 16, lineHeight: 24, color: ui.textSecondary, marginTop: 2 },
}));
