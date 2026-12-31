import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, ScrollView, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { Heading, Text } from "../../src/components/common/Text";
import * as Location from "expo-location";
import { StatusBar } from "expo-status-bar";
import { Icon, type IconName } from "../../src/components/common/Icon";
import { useRouter, useFocusEffect } from "expo-router";
import { CitizenShell } from "../../src/components/citizen/CitizenShell";
import { ScreenBackButton } from "../../src/components/common/ScreenBackButton";
import {
  postSosLocation,
  startCitizenSos,
  cancelSosWithPin,
  checkSosPinsSet } from "../../src/auth/api";
import { PinKeypad } from "../../src/components/sos/PinKeypad";
import { Slab } from "../../src/components/common/Slab";
import { sosAudioService } from "../../src/services/sosAudio";
import { themed } from "../../src/theme/themed";
import { useTheme } from "../../src/theme/ThemeContext";

const PING_MS = 15000;

type PendingIntent = "cancel" | "safe";

export default function CitizenSosScreen() {
  const styles = useStyles();
  const { colors: ui, isDark } = useTheme();
  const { height } = useWindowDimensions();
  const router = useRouter();
  const [perm, setPerm] = useState<Location.PermissionStatus | null>(null);
  const [sosId, setSosId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [silent, setSilent] = useState(false);
  const pingRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // PIN gate
  const [pinsConfigured, setPinsConfigured] = useState<boolean | null>(null); // null = loading

  // PIN keypad (for cancellation)
  const [pinVisible, setPinVisible] = useState(false);
  const [pinIntent, setPinIntent] = useState<PendingIntent>("cancel");
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinLoading, setPinLoading] = useState(false);

  // ── Permissions + PIN status ───────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setPerm(status);
    })();
  }, []);

  useFocusEffect(
    useCallback(() => {
      checkSosPinsSet()
        .then(({ pinsConfigured: configured }) => setPinsConfigured(configured))
        .catch(() => setPinsConfigured(false));
    }, [])
  );

  // ── Cleanup on unmount ─────────────────────────────────────────────────────
  const clearPing = useCallback(() => {
    if (pingRef.current) {
      clearInterval(pingRef.current);
      pingRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearPing();
      sosAudioService.stop();
    };
  }, [clearPing]);

  // ── Location ping ──────────────────────────────────────────────────────────
  const pingOnce = async (id: string) => {
    const loc = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced });
    await postSosLocation(id, {
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude,
      accuracy: loc.coords.accuracy ?? undefined });
  };

  const startPing = (id: string) => {
    clearPing();
    pingRef.current = setInterval(() => {
      pingOnce(id).catch(() => null);
    }, PING_MS);
  };

  // ── Start SOS ──────────────────────────────────────────────────────────────
  const handleStart = async () => {
    if (perm !== Location.PermissionStatus.GRANTED) {
      Alert.alert("Location required", "Allow location to send SOS.");
      return;
    }

    // Gate: must have PINs configured first
    if (!pinsConfigured) {
      Alert.alert(
        "SOS PINs required",
        "Set up your Safety PIN and Duress Code in Settings before starting SOS.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Open Settings", onPress: () => router.push("/(citizen)/sos-pins") },
        ]
      );
      return;
    }

    setBusy(true);
    try {
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High });
      const res = await startCitizenSos({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        isSilent: silent });
      setSosId(res.sosId);
      // Start audio capture (fire-and-forget; silent on permission denial)
      sosAudioService.start(res.sosId).catch(() => null);
      await pingOnce(res.sosId).catch(() => null);
      startPing(res.sosId);
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Could not start SOS");
    } finally {
      setBusy(false);
    }
  };

  // ── PIN cancellation flow ──────────────────────────────────────────────────
  const openPinModal = (intent: PendingIntent) => {
    setPinIntent(intent);
    setPinError(null);
    setPinVisible(true);
  };

  const handlePinSubmit = async (pin: string) => {
    if (!sosId) return;
    setPinLoading(true);
    setPinError(null);
    try {
      await cancelSosWithPin(sosId, { pin, intent: pinIntent });
      // Success — close everything, go back to normal UI (even if it was duress)
      setPinVisible(false);
      clearPing();
      sosAudioService.stop();
      setSosId(null);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Error";
      if (msg.toLowerCase().includes("incorrect") || msg.includes("401")) {
        setPinError("Incorrect PIN. Try again.");
      } else {
        setPinError(msg);
      }
    } finally {
      setPinLoading(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  const active = !!sosId;
  const located = perm === Location.PermissionStatus.GRANTED;

  return (
    <CitizenShell>
      <StatusBar style={isDark ? "light" : "dark"} />
      <ScrollView contentContainerStyle={styles.container}>
        <ScreenBackButton fallbackHref="/(citizen)/home" />
        <Heading size={34} style={active && { color: ui.danger }}>{active ? "SOS is live" : "Send help to me"}</Heading>
        <Text style={styles.body}>
          {active
            ? "Your location and audio are being sent to emergency responders. Use your Safety PIN to end this session."
            : `Your location updates every ${PING_MS / 1000} seconds, with short audio clips. End it any time with your Safety PIN.`}
        </Text>

        <Row
          icon="location"
          title={perm === null ? "Checking your location" : located ? "Location is on" : "Location is off"}
          detail={perm === null || located ? undefined : "Turn on location access in your phone's settings to use SOS."}
          warn={perm !== null && !located}
        />

        <Row
          icon={silent ? "mic-off" : "mic"}
          title={silent ? "Silent mode is on" : "Silent mode is off"}
          action={active ? undefined : silent ? "Turn off" : "Turn on"}
          onPress={() => setSilent(!silent)}
          disabled={busy}
        />

        {pinsConfigured === null || active ? null : (
          <Row
            icon={pinsConfigured ? "lock-closed" : "lock-open"}
            title={pinsConfigured ? "Safety PIN is set" : "Set your Safety PIN first"}
            detail={pinsConfigured ? undefined : "You need a Safety PIN and Duress Code before you can start an SOS."}
            action={pinsConfigured ? "Manage" : "Set up"}
            warn={!pinsConfigured}
            onPress={() => router.push("/(citizen)/sos-pins")}
          />
        )}
      </ScrollView>

      {active ? (
        <View>
          <Slab
            label="I'm safe: enter PIN"
            icon="shield-checkmark"
            busy={busy}
            onPress={() => openPinModal("safe")}
            style={styles.endBtn}
          />
          <Slab label="Cancel SOS: enter PIN" icon="close" tone="quiet" disabled={busy} onPress={() => openPinModal("cancel")} />
        </View>
      ) : (
        <Slab
          tall
          tone="sos"
          icon="siren"
          label="Start SOS"
          labelSize={height < 700 ? 36 : 44}
          busy={busy}
          disabled={!located || pinsConfigured === null}
          onPress={handleStart}
          style={{ height: Math.max(130, Math.min(230, height * 0.26)) }}
        />
      )}

      {/* PIN entry modal */}
      <PinKeypad
        visible={pinVisible}
        title={
          pinIntent === "safe"
            ? "Enter your Safety PIN"
            : "Enter your Safety PIN"
        }
        subtitle="4–8 digit PIN. Enter your Duress Code instead to secretly keep help coming."
        onSubmit={handlePinSubmit}
        onCancel={() => {
          setPinVisible(false);
          setPinError(null);
        }}
        loading={pinLoading}
        errorMessage={pinError}
      />
    </CitizenShell>
  );
}

function Row({
  icon,
  title,
  detail,
  action,
  warn,
  disabled,
  onPress,
}: {
  icon: IconName;
  title: string;
  detail?: string;
  action?: string;
  warn?: boolean;
  disabled?: boolean;
  onPress?: () => void;
}) {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  return (
    <View style={styles.row}>
      <Icon name={icon} size={24} color={warn ? ui.danger : ui.text} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, warn && { color: ui.danger }]}>{title}</Text>
        {detail ? <Text style={styles.rowDetail}>{detail}</Text> : null}
      </View>
      {action ? (
        <TouchableOpacity onPress={onPress} disabled={disabled} style={styles.rowAction} accessibilityRole="button" accessibilityLabel={`${title}. ${action}`}>
          <Text style={styles.rowActionText}>{action}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const useStyles = themed((ui) => ({
  container: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24 },
  body: { fontSize: 17, lineHeight: 25, marginTop: 8, marginBottom: 14, color: ui.text },
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 54, borderTopWidth: 1, borderTopColor: ui.border, paddingVertical: 4 },
  rowTitle: { fontSize: 17, lineHeight: 23, fontWeight: "600" },
  rowDetail: { fontSize: 15, lineHeight: 21, color: ui.textSecondary, paddingBottom: 6 },
  rowAction: { minHeight: 44, minWidth: 44, justifyContent: "center", alignItems: "flex-end" },
  rowActionText: { fontSize: 17, fontWeight: "700", color: ui.accent },
  endBtn: { minHeight: 84 },
}));
