import React, { useRef, useState } from "react";
import { Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon, type IconName } from "../../src/components/common/Icon";
import { Heading, Text } from "../../src/components/common/Text";
import { Wordmark } from "../../src/components/common/Wordmark";
import { useTheme } from "../../src/theme/ThemeContext";
import { themed } from "../../src/theme/themed";

const SLIDES: { icon: IconName; title: string; body: string; tone: "fill" | "fillAlt" | "sos" }[] = [
  {
    icon: "document-text",
    title: "Report what you saw",
    body: "Say what happened and where. Add photos, video or a voice note. You can leave your name out.",
    tone: "fill",
  },
  {
    icon: "map",
    title: "See what is happening near you",
    body: "The map shows where incidents have been reported, so you can plan your route.",
    tone: "fillAlt",
  },
  {
    icon: "siren",
    title: "Call for help",
    body: "SOS shares your location and short audio clips until you end it with your Safety PIN.",
    tone: "sos",
  },
];

export default function OnboardingScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scroll = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);
  const last = index === SLIDES.length - 1;
  const done = () => router.replace("/(auth)/login");

  const next = () => {
    if (last) return done();
    scroll.current?.scrollTo({ x: (index + 1) * width, animated: true });
    setIndex(index + 1);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors[SLIDES[index].tone] }]}>
      <StatusBar style="light" />
      <View style={[styles.top, { paddingTop: insets.top + 20 }]}>
        <Wordmark width={112} color={colors.onFill} />
        {last ? null : (
          <Pressable onPress={done} style={styles.skip} accessibilityRole="button">
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        ref={scroll}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1 }}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
      >
        {SLIDES.map((s) => (
          <ScrollView key={s.title} style={{ width }} contentContainerStyle={styles.slide}>
            <Icon name={s.icon} size={72} color={colors.onFill} />
            <Heading size={44} style={styles.title}>{s.title}</Heading>
            <Text style={styles.body}>{s.body}</Text>
          </ScrollView>
        ))}
      </ScrollView>

      <View
        style={styles.stops}
        accessible
        accessibilityLabel={`Page ${index + 1} of ${SLIDES.length}`}
      >
        <View style={styles.rail} />
        {SLIDES.map((s, i) => (
          <View key={s.title} style={[styles.stop, i <= index && { backgroundColor: colors.onFill }, i > index && { backgroundColor: colors[SLIDES[index].tone] }]} />
        ))}
      </View>

      <Pressable
        onPress={next}
        accessibilityRole="button"
        style={({ pressed }) => [styles.next, { paddingBottom: insets.bottom + 20 }, pressed && { opacity: 0.85 }]}
      >
        <Text style={styles.nextText}>{last ? "Get started" : "Next"}</Text>
        <Icon name="arrow-forward" size={26} color={colors.text} />
      </Pressable>
    </View>
  );
}

const useStyles = themed((ui) => ({
  screen: { flex: 1 },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 24, minHeight: 48 },
  skip: { minHeight: 44, minWidth: 60, alignItems: "flex-end", justifyContent: "center" },
  skipText: { fontSize: 17, fontWeight: "700", color: ui.onFill },
  slide: { flexGrow: 1, justifyContent: "flex-end", paddingHorizontal: 24, paddingTop: 24, paddingBottom: 28 },
  title: { color: ui.onFill, marginTop: 24 },
  body: { fontSize: 18, lineHeight: 27, color: ui.onFill, marginTop: 14 },
  stops: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", width: 132, marginLeft: 24, marginBottom: 28 },
  rail: { position: "absolute", left: 4, right: 4, height: 4, backgroundColor: ui.onFill },
  stop: { width: 20, height: 20, borderRadius: 10, borderWidth: 4, borderColor: ui.onFill },
  next: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: ui.bg, paddingHorizontal: 24, paddingTop: 20 },
  nextText: { fontSize: 20, fontWeight: "700", color: ui.text },
}));
