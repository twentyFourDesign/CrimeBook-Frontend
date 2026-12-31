import { useEffect } from "react";
import { ScrollView } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../../src/auth/AuthContext";
import { ProgressLine, type Stage } from "../../../src/components/common/Line";
import { Slab } from "../../../src/components/common/Slab";
import { Heading, Text } from "../../../src/components/common/Text";
import { useTheme } from "../../../src/theme/ThemeContext";

const STAGES: Stage[] = [
  { label: "Documents sent", done: true },
  { label: "Checking your identity", done: true, current: true },
  { label: "Confirming your address", done: false },
  { label: "Approved", done: false },
];

export default function CitizenReview() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { refreshUser } = useAuth();
  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const note = { fontSize: 16, lineHeight: 24, color: colors.textSecondary };
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }}
    >
      <StatusBar style="auto" />
      <Heading size={38}>We are checking your details</Heading>
      <Text style={{ fontSize: 17, lineHeight: 26, marginTop: 12, marginBottom: 32 }}>
        You asked to become a verified community member. We will tell you when it is approved.
      </Text>
      <ProgressLine stages={STAGES} />
      <Text style={[note, { marginTop: 16, marginBottom: 32 }]}>This usually takes 24 to 48 hours.</Text>
      <Slab label="Go to the map" trailing="arrow-forward" onPress={() => router.replace("/(citizen)/home")} />
      <Text style={[note, { marginTop: 14 }]}>You can use the app as a citizen while you wait.</Text>
    </ScrollView>
  );
}
