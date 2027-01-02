import { useRef, useState } from "react";
import { Alert, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, View } from "react-native";
import * as Location from "expo-location";
import { StatusBar } from "expo-status-bar";
import { useRouter } from "expo-router";
import { looksLikeEmergency } from "../../src/assistant/emergency";
import { askAssistant, type AssistantMessage } from "../../src/auth/api";
import { CitizenShell } from "../../src/components/citizen/CitizenShell";
import { CrimeBookLoader } from "../../src/components/common/CrimeBookLoader";
import { TextLink } from "../../src/components/common/Field";
import { Icon } from "../../src/components/common/Icon";
import { ScreenBackButton } from "../../src/components/common/ScreenBackButton";
import { Slab } from "../../src/components/common/Slab";
import { Heading, Text, TextInput } from "../../src/components/common/Text";
import { themed } from "../../src/theme/themed";
import { useTheme } from "../../src/theme/ThemeContext";

const SENT_HISTORY = 13; // odd, so it always starts with a question; the server takes no more
const EXAMPLES = [
  "What crimes were reported near me this month?",
  "How can I stay safe on public transport at night?",
  "My phone was stolen. What should I do first?",
];

type Line = AssistantMessage & { emergency?: boolean };
type Coords = { latitude: number; longitude: number };

/** Kept in memory only: leaving the screen clears it, in case someone else picks up the phone. */
export default function AssistantScreen() {
  const styles = useStyles();
  const { colors: ui, isDark } = useTheme();
  const scroll = useRef<ScrollView>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [here, setHere] = useState<Coords | null>(null);
  const [locating, setLocating] = useState(false);

  const ask = async (conversation: Line[]) => {
    setLines(conversation);
    setError(null);
    setBusy(true);
    try {
      const history = conversation.slice(-SENT_HISTORY).map(({ role, content }) => ({ role, content }));
      const { reply, emergency } = await askAssistant(history, here);
      setLines([...conversation, { role: "assistant", content: reply, emergency }]);
    } catch (e) {
      // A phone with no signal gives a technical message, so only the server's own words are shown.
      const message = e instanceof Error ? e.message : "";
      setError(message.includes("112") ? message : "Could not reach the assistant. If you are in danger, call 112 or use SOS.");
    } finally {
      setBusy(false);
    }
  };

  const send = (text: string) => {
    const content = text.trim();
    if (!content || busy) return;
    setDraft("");
    // After a failed question, the new one takes its place, because questions and answers must alternate.
    const kept = lines.at(-1)?.role === "user" ? lines.slice(0, -1) : lines;
    void ask([...kept, { role: "user", content, emergency: looksLikeEmergency(content) }]);
  };

  const toggleLocation = async () => {
    if (here) return setHere(null);
    setLocating(true);
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) {
        Alert.alert("Location is off", "Allow location for CrimeBook in your phone's settings, or name a place in your question.");
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setHere({ latitude: coords.latitude, longitude: coords.longitude });
    } catch {
      Alert.alert("Could not find your location", "Try again, or name a place in your question.");
    } finally {
      setLocating(false);
    }
  };

  // Shown once, under the newest message that calls for it.
  const urgent = lines.findLastIndex((l) => l.emergency);

  return (
    <CitizenShell>
      <StatusBar style={isDark ? "light" : "dark"} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.header}>
          <ScreenBackButton fallbackHref="/(citizen)/home" />
          <Heading size={24} style={{ flex: 1 }}>Ask about safety</Heading>
        </View>
        <Emergency />

        <ScrollView
          ref={scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => lines.length > 0 && scroll.current?.scrollToEnd({ animated: true })}
        >
          <Text style={styles.body}>
            An AI answers here, and it can be wrong. No person reads this chat, so it can't send help.
          </Text>
          <Text style={styles.small}>
            Your questions go to Anthropic, the US company that runs the AI, which may keep them for up to 30 days.
            CrimeBook doesn't save them. Leave out names, addresses and phone numbers.
          </Text>

          {lines.length === 0 ? (
            <View style={styles.examples}>
              {EXAMPLES.map((q) => (
                <Pressable
                  key={q}
                  onPress={() => send(q)}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.example, pressed && { opacity: 0.6 }]}
                >
                  <Text style={styles.exampleText}>{q}</Text>
                  <Icon name="arrow-forward" size={22} color={ui.text} />
                </Pressable>
              ))}
            </View>
          ) : null}

          {lines.map((l, i) => (
            <View key={i}>
              <View style={l.role === "user" ? styles.question : styles.answer} accessibilityLiveRegion={l.role === "user" ? "none" : "polite"}>
                <Text style={styles.who}>{l.role === "user" ? "You" : "AI assistant"}</Text>
                <Text style={styles.body} selectable>{l.content}</Text>
              </View>
              {i === urgent ? (
                <View style={styles.urgent} accessibilityLiveRegion="assertive">
                  <Text style={styles.urgentText}>In danger now? Get help first.</Text>
                  <Emergency tall />
                </View>
              ) : null}
            </View>
          ))}

          {busy ? (
            <View style={styles.waiting} accessible accessibilityLabel="Waiting for an answer" accessibilityLiveRegion="polite">
              <CrimeBookLoader size="small" barColor={ui.text} ballColor={ui.accent} />
            </View>
          ) : null}
          {error ? (
            <View style={styles.answer} accessibilityLiveRegion="polite">
              <Text style={[styles.body, { color: ui.danger }]}>{error}</Text>
              <TextLink label="Try again" onPress={() => ask(lines)} />
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.composer}>
          <Pressable
            onPress={toggleLocation}
            disabled={locating}
            style={styles.location}
            accessibilityRole="switch"
            accessibilityState={{ checked: !!here, busy: locating }}
            accessibilityLabel="Use my location"
          >
            <Icon name={here ? "location" : "location-outline"} size={22} color={ui.accent} />
            <Text style={styles.locationText}>
              {locating ? "Finding your location" : here ? "Using my location. Tap to stop" : "Use my location"}
            </Text>
          </Pressable>
          <View style={styles.inputRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Type your question"
              accessibilityLabel="Your question"
              multiline
              maxLength={1000}
              style={styles.input}
            />
            <Pressable
              onPress={() => send(draft)}
              disabled={busy || !draft.trim()}
              accessibilityRole="button"
              accessibilityLabel="Send"
              accessibilityState={{ disabled: busy || !draft.trim() }}
              style={[styles.send, { backgroundColor: busy || !draft.trim() ? ui.fillDisabled : ui.fill }]}
            >
              <Icon name="send" size={24} color={ui.onFill} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </CitizenShell>
  );
}

/** 112 comes first: it works without a Safety PIN, and without any officer nearby using CrimeBook. */
function Emergency({ tall }: { tall?: boolean }) {
  const styles = useStyles();
  const router = useRouter();
  const call = () =>
    Linking.openURL("tel:112").catch(() => Alert.alert("Could not open the phone", "Dial 112 from your phone's keypad."));
  const size = tall ? styles.tall : styles.short;
  return (
    <View style={styles.emergency}>
      <Slab tone="sos" icon="call" label="Call 112" tall={tall} onPress={call} style={[styles.half, size]} />
      <Slab tone="sos" icon="siren" label="SOS" tall={tall} onPress={() => router.push("/(citizen)/sos")} style={[styles.half, size]} />
    </View>
  );
}

const useStyles = themed((ui) => ({
  header: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 20, minHeight: 56 },
  emergency: { flexDirection: "row", gap: 2 },
  half: { flex: 1 },
  short: { minHeight: 52, paddingVertical: 8 },
  tall: { minHeight: 104 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20, gap: 12 },
  body: { fontSize: 17, lineHeight: 25, color: ui.text },
  small: { fontSize: 15, lineHeight: 21, color: ui.textSecondary },
  examples: { marginTop: 8 },
  example: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 64, paddingVertical: 10, borderTopWidth: 1, borderTopColor: ui.border },
  exampleText: { flex: 1, fontSize: 17, lineHeight: 24, fontWeight: "600", color: ui.text },
  who: { fontSize: 15, lineHeight: 21, fontWeight: "700", color: ui.accent },
  question: { backgroundColor: ui.surfaceFaint, marginHorizontal: -20, paddingHorizontal: 20, paddingVertical: 12 },
  answer: { paddingVertical: 4 },
  urgent: { marginHorizontal: -20, marginTop: 12 },
  urgentText: { fontSize: 17, lineHeight: 24, fontWeight: "700", color: ui.danger, paddingHorizontal: 20, paddingBottom: 8 },
  waiting: { alignItems: "flex-start", paddingVertical: 12 },
  composer: { borderTopWidth: 1, borderTopColor: ui.border, backgroundColor: ui.bg },
  location: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, paddingHorizontal: 20 },
  locationText: { fontSize: 15, fontWeight: "600", color: ui.accent },
  inputRow: { flexDirection: "row", alignItems: "flex-end" },
  input: { flex: 1, backgroundColor: ui.surfaceFaint, paddingHorizontal: 20, paddingVertical: 14, minHeight: 56, maxHeight: 140, fontSize: 17, color: ui.text },
  send: { width: 64, height: 56, alignItems: "center", justifyContent: "center" },
}));
