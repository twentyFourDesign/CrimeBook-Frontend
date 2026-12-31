import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, TouchableOpacity, View } from "react-native";
import { Text, TextInput } from "../src/components/common/Text";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  fetchOpenPilots,
  sendPilotReport,
  withdrawPilotReport,
  type OpenPilot,
} from "../src/auth/api";
import { ScreenBackButton } from "../src/components/common/ScreenBackButton";
import { Icon } from "../src/components/common/Icon";
import { themed } from "../src/theme/themed";
import { useTheme } from "../src/theme/ThemeContext";
import { HEADING_FONT } from "../src/theme/fonts";

const EVENTS = [
  ["ARMED_ATTACK", "Armed attack"],
  ["BOMBING", "Bomb or explosion"],
  ["ABDUCTION", "Kidnapping"],
  ["COMMUNAL_CLASH", "Clash between communities"],
  ["OTHER", "Something else"],
] as const;

const TARGETS = [
  ["CIVILIANS", "People at home, at work or travelling"],
  ["SCHOOL", "A school"],
  ["PLACE_OF_WORSHIP", "A church or mosque"],
  ["MARKET_OR_TRANSPORT", "A market or motor park"],
  ["SECURITY_FORCES", "Police, soldiers or vigilantes"],
  ["OTHER", "Something else"],
] as const;

const ROLES = [
  ["SAW_IT", "I saw it"],
  ["WAS_TOLD", "Someone told me"],
] as const;

function Choice<T extends string>(props: {
  question: string;
  options: readonly (readonly [T, string])[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  const styles = useStyles();
  return (
    <View style={styles.block} accessibilityRole="radiogroup">
      <Text style={styles.question}>{props.question}</Text>
      {props.options.map(([value, label]) => {
        const on = props.value === value;
        return (
          <TouchableOpacity
            key={value}
            style={[styles.option, on && styles.optionOn]}
            onPress={() => props.onChange(value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
          >
            <Text style={[styles.optionText, on && styles.optionTextOn]}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

/** YYYY-MM-DD for day/month/year typed as numbers, or null if it is not a real date. */
function toIsoDate(d: string, m: string, y: string) {
  if (!/^\d{1,2}$/.test(d) || !/^\d{1,2}$/.test(m) || !/^\d{4}$/.test(y)) return null;
  const iso = `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : null;
}

/**
 * Anonymous research report. Outside the (citizen) group and sent without the
 * access token. Asks for no location permission, text, name or media, and
 * keeps nothing on the phone.
 */
export default function ResearchPilotScreen() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const [pilot, setPilot] = useState<OpenPilot | null>(null);
  const [loading, setLoading] = useState(true);
  const [agreed, setAgreed] = useState(false);
  const [eventType, setEventType] = useState<(typeof EVENTS)[number][0] | null>(null);
  const [target, setTarget] = useState<(typeof TARGETS)[number][0] | null>(null);
  const [role, setRole] = useState<(typeof ROLES)[number][0] | null>(null);
  const [lga, setLga] = useState<string | null>(null);
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [code, setCode] = useState("");

  useEffect(() => {
    fetchOpenPilots()
      .then((r) => setPilot(r.pilots[0] ?? null))
      .catch((e) => setMessage(e instanceof Error ? e.message : "Could not load"))
      .finally(() => setLoading(false));
  }, []);

  const eventDate = toIsoDate(day, month, year);
  const ready = agreed && eventType && target && role && lga && eventDate;

  async function submit() {
    if (!pilot || !ready || busy) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await sendPilotReport(pilot.slug, {
        consent: true,
        consentVersion: pilot.consentVersion,
        eventDate,
        eventType,
        targetType: target,
        reporterRole: role,
        lga,
      });
      setReceipt(res.receipt);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not send the report");
    } finally {
      setBusy(false);
    }
  }

  async function withdraw() {
    if (busy) return;
    setBusy(true);
    try {
      await withdrawPilotReport(code);
      setCode("");
      setMessage("The report has been deleted.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not delete the report");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <ScreenBackButton fallbackHref="/(citizen)/community" />
        <Text style={styles.title}>Research reporting pilot</Text>
        <Text style={styles.warning}>
          This is a study. Nobody will be sent to help. In an emergency, call 112.
        </Text>
        {loading && <ActivityIndicator color={ui.accent} />}
        {!loading && !pilot && <Text style={styles.body}>No study is open at the moment.</Text>}

        {receipt ? (
          <View style={styles.block}>
            <Text style={styles.question}>Report sent</Text>
            <Text style={styles.body}>
              This code lets you delete your report later. It will not be shown again.
            </Text>
            <Text style={styles.receipt} selectable>{receipt}</Text>
          </View>
        ) : (
          pilot && (
            <>
              <Text style={styles.body}>{pilot.consentText}</Text>
              <TouchableOpacity
                style={[styles.option, agreed && styles.optionOn]}
                onPress={() => setAgreed(!agreed)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: agreed }}
              >
                <Text style={[styles.optionText, agreed && styles.optionTextOn]}>
                  {agreed ? <Icon name="checkmark" size={14} /> : null}{agreed ? " " : ""}I have read this and agree to take part
                </Text>
              </TouchableOpacity>
              {agreed && (
                <>
                  <Choice question="What happened?" options={EVENTS} value={eventType} onChange={setEventType} />
                  <Choice question="Who or what was attacked?" options={TARGETS} value={target} onChange={setTarget} />
                  <Choice question="How do you know?" options={ROLES} value={role} onChange={setRole} />
                  <Choice
                    question="Which local government area?"
                    options={pilot.lgas.map((l) => [l, l] as const)}
                    value={lga}
                    onChange={setLga}
                  />
                  <View style={styles.block}>
                    <Text style={styles.question}>What day was it?</Text>
                    <View style={styles.row}>
                      <TextInput style={styles.input} value={day} onChangeText={setDay} placeholder="Day" accessibilityLabel="Day" keyboardType="number-pad" maxLength={2} />
                      <TextInput style={styles.input} value={month} onChangeText={setMonth} placeholder="Month" accessibilityLabel="Month" keyboardType="number-pad" maxLength={2} />
                      <TextInput style={styles.input} value={year} onChangeText={setYear} placeholder="Year" accessibilityLabel="Year" keyboardType="number-pad" maxLength={4} />
                    </View>
                  </View>
                  <TouchableOpacity
                    style={[styles.button, (!ready || busy) && styles.buttonOff]}
                    disabled={!ready || busy}
                    onPress={submit}
                    accessibilityRole="button"
                  >
                    <Text style={styles.buttonText}>Send report</Text>
                  </TouchableOpacity>
                </>
              )}
            </>
          )
        )}

        {message && <Text style={styles.body}>{message}</Text>}

        {!receipt && (
          <View style={styles.block}>
            <Text style={styles.question}>Delete an earlier report</Text>
            <TextInput style={styles.input} value={code} onChangeText={setCode} placeholder="Your code" accessibilityLabel="Your code" autoCapitalize="characters" autoCorrect={false} />
            <TouchableOpacity
              style={[styles.option, code.length < 16 && { opacity: 0.6 }]}
              disabled={code.length < 16 || busy}
              onPress={withdraw}
              accessibilityRole="button"
            >
              <Text style={styles.optionText}>Delete report</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = themed((ui) => ({
  screen: { flex: 1, backgroundColor: ui.bg },
  container: { padding: 20, paddingBottom: 48, gap: 16 },
  title: { fontSize: 34, lineHeight: 41, fontFamily: HEADING_FONT, color: ui.text },
  warning: { fontSize: 16, lineHeight: 23, color: ui.warning, backgroundColor: ui.warningBg, padding: 12 },
  body: { fontSize: 17, color: ui.text, lineHeight: 26 },
  block: { gap: 4, marginTop: 12 },
  question: { fontSize: 24, lineHeight: 30, fontFamily: HEADING_FONT, color: ui.text },
  option: { minHeight: 52, justifyContent: "center", paddingHorizontal: 16, paddingVertical: 12, backgroundColor: ui.surfaceFaint },
  optionOn: { backgroundColor: ui.fill },
  optionText: { fontSize: 17, fontWeight: "600", color: ui.text },
  optionTextOn: { color: ui.onFill },
  row: { flexDirection: "row", gap: 8 },
  input: { flex: 1, minWidth: 0, minHeight: 52, backgroundColor: ui.surfaceFaint, borderBottomWidth: 2, borderBottomColor: ui.borderStrong, paddingHorizontal: 14, fontSize: 17, color: ui.text },
  button: { backgroundColor: ui.fill, minHeight: 60, paddingHorizontal: 20, justifyContent: "center" },
  buttonOff: { backgroundColor: ui.fillDisabled },
  buttonText: { color: ui.onFill, fontSize: 18, fontWeight: "700" },
  receipt: { fontSize: 30, fontFamily: HEADING_FONT, color: ui.text, paddingVertical: 16 },
}));
