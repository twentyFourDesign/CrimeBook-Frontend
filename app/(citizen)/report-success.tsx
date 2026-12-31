import { ScrollView, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "../../src/components/common/Icon";
import { ProgressLine } from "../../src/components/common/Line";
import { Slab } from "../../src/components/common/Slab";
import { Heading, Text } from "../../src/components/common/Text";
import { sentenceCase } from "../../src/constants/labels";
import { useTheme } from "../../src/theme/ThemeContext";

type Badge = { name: string; pointsValue: number };

function parseBadge(raw?: string): Badge | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function ReportSuccess() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { displayCaseId, newBadge } = useLocalSearchParams<{ displayCaseId?: string; newBadge?: string }>();
  const badge = parseBadge(newBadge);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ backgroundColor: colors.fill, paddingHorizontal: 24, paddingTop: insets.top + 48, paddingBottom: 32 }}>
          <Heading size={44} style={{ color: colors.onFill }}>Your report is sent</Heading>
          {displayCaseId ? (
            <Text style={{ fontSize: 18, lineHeight: 26, color: colors.onFill, marginTop: 12 }}>Reference {displayCaseId}</Text>
          ) : null}
        </View>

        <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 24 }}>
          <ProgressLine
            stages={[
              { label: "Sent", detail: "Just now", done: true, current: true },
              { label: "Verified by police", done: false },
              { label: "Being investigated", done: false },
              { label: "Resolved", done: false },
            ]}
          />
          <Text style={{ fontSize: 17, lineHeight: 26, color: colors.textSecondary, marginTop: 20 }}>
            Follow it under Reports. If you are in danger now, use SOS.
          </Text>
          {badge ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 14, marginTop: 24 }}>
              <Icon name="ribbon" size={30} color={colors.accent} />
              <Text style={{ flex: 1, fontSize: 17, lineHeight: 24, fontWeight: "600" }}>
                You earned a badge: {sentenceCase(badge.name)}, {badge.pointsValue} points
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 12), gap: 12 }}>
        <Slab label="See your reports" trailing="arrow-forward" onPress={() => router.replace("/(citizen)/my-reports")} />
        <Slab label="Back to the map" tone="quiet" onPress={() => router.replace("/(citizen)/home")} />
      </View>
    </View>
  );
}
