import { View, StyleSheet, ScrollView } from "react-native";
import { Slab } from "../../src/components/common/Slab";
import { Text, TextInput } from "../../src/components/common/Text";
import { CrimeBookLoader } from "../../src/components/common/CrimeBookLoader";
import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { MAP_DARK, MAP_LIGHT } from "../../src/theme/mapStyle";
import { SafeScreen } from "../../src/components/common/SafeScreen";
import { StatusBar } from "expo-status-bar";
import { Icon } from "../../src/components/common/Icon";
import * as Location from "expo-location";
import MapView, { PROVIDER_GOOGLE, Region } from "react-native-maps";
import { useReportDraft } from "../../src/report/ReportDraftContext";
import { addressAt, coordsOf } from "../../src/report/geocode";
import { ReportProgress } from "../../src/report/ReportProgress";
import { ReportScreenHeader } from "../../src/components/report/ReportScreenHeader";
import { ReportContinueButton } from "../../src/components/report/ReportContinueButton";
import { ReportFooter } from "../../src/components/report/ReportFooter";
import { useReportScreenLayout } from "../../src/report/reportScreenLayout";
import { themed } from "../../src/theme/themed";
import { useTheme } from "../../src/theme/ThemeContext";

export default function ReportStep3() {
  const styles = useStyles();
  const { colors: ui, isDark } = useTheme();
  const router = useRouter();
  const layout = useReportScreenLayout();
  const { draft, updateDraft } = useReportDraft();
  const [location, setLocation] = useState(draft.locationText);
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsLat, setGpsLat] = useState<number | null>(draft.latitude);
  const [gpsLng, setGpsLng] = useState<number | null>(draft.longitude);

  const [region, setRegion] = useState<Region>({
    latitude: draft.latitude || 6.5244, // Default to Lagos
    longitude: draft.longitude || 3.3792,
    latitudeDelta: 0.005,
    longitudeDelta: 0.005 });

  // True when the address was typed after the pin was last placed.
  const typedSincePin = useRef(false);
  const pinMoves = useRef(0);

  const placePin = async (lat: number, lng: number) => {
    const move = ++pinMoves.current;
    typedSincePin.current = false;
    setGpsLat(lat);
    setGpsLng(lng);
    updateDraft({ latitude: lat, longitude: lng });
    const address = await addressAt({ latitude: lat, longitude: lng });
    // Skip if the pin moved again or the person started typing meanwhile.
    if (!address || move !== pinMoves.current || typedSincePin.current) return;
    setLocation(address);
    updateDraft({ locationText: address });
  };

  return (
    <SafeScreen hasFooter>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerStyle={layout.scrollContentStyle}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <ReportScreenHeader step={3} title="Where was it?" />

        <ReportProgress currentStep={3} />

        <Text style={styles.fieldLabel}>Address or area</Text>
        <TextInput
          style={styles.input}
          placeholder="Allen Avenue, Ikeja"
          placeholderTextColor={ui.textTertiary}
          value={location}
          onChangeText={(text) => {
            typedSincePin.current = true;
            setLocation(text);
          }}
        />

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <Slab
          label="Use where I am now"
          icon="locate"
          tone="quiet"
          busy={gpsLoading}
          style={{ marginBottom: 16 }}
          onPress={async () => {
            setError(null);
            setGpsLoading(true);
            try {
              const { status } = await Location.requestForegroundPermissionsAsync();
              if (status !== "granted") {
                setError("Location permission denied. You can still type the address manually.");
                return;
              }

              const pos = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.High });

              const lat = pos.coords.latitude;
              const lng = pos.coords.longitude;

              setRegion({
                latitude: lat,
                longitude: lng,
                latitudeDelta: 0.005,
                longitudeDelta: 0.005 });
              await placePin(lat, lng);
            } catch {
              setError("Could not fetch your current location. Try again or type it manually.");
            } finally {
              setGpsLoading(false);
            }
          }}
        />

        <View style={styles.mapBox}>
          <MapView
            customMapStyle={isDark ? MAP_DARK : MAP_LIGHT}
            provider={PROVIDER_GOOGLE}
            style={styles.map}
            region={region}
            onRegionChangeComplete={(newRegion, details) => {
              // The map also reports its own first load and animations.
              if (details?.isGesture === false) return;
              setRegion(newRegion);
              placePin(newRegion.latitude, newRegion.longitude);
            }}
          />
          <View style={styles.mapPinContainer} pointerEvents="none">
            <Icon name="location" size={44} color={isDark ? ui.onFill : ui.fill} />
          </View>
        </View>

        {gpsLat != null && gpsLng != null && (
          <Text style={styles.coordsText}>
            Pin at {gpsLat.toFixed(5)}, {gpsLng.toFixed(5)}
          </Text>
        )}

      </ScrollView>
      <ReportFooter>
        <ReportContinueButton
          disabled={!location.trim() || resolving}
          onPress={async () => {
            const text = location.trim();
            if (!text || resolving) return;
            setError(null);
            setResolving(true);
            try {
              const hasPin = gpsLat != null && gpsLng != null;
              let lat = gpsLat;
              let lng = gpsLng;

              if (!hasPin || typedSincePin.current) {
                const found = await coordsOf(text);
                if (found) {
                  lat = found.latitude;
                  lng = found.longitude;
                }
              }

              updateDraft({
                locationText: text,
                latitude: lat,
                longitude: lng });
              router.push("/(citizen)/report-step4");
            } finally {
              setResolving(false);
            }
          }}
        />
        {resolving && (
          <View style={[styles.resolvingRow, { marginTop: 12, marginBottom: 0 }]}>
            <CrimeBookLoader size="small" />
            <Text style={styles.resolvingText}>Resolving location…</Text>
          </View>
        )}
      </ReportFooter>
    </SafeScreen>
  );
}

const useStyles = themed((ui) => ({
  fieldLabel: { fontSize: 17, fontWeight: "700", color: ui.text, marginBottom: 8 },
  input: { backgroundColor: ui.surfaceFaint, borderBottomWidth: 2, borderBottomColor: ui.borderStrong, paddingHorizontal: 14, paddingVertical: 14, minHeight: 52, fontSize: 17, color: ui.text, marginBottom: 16 },
  mapBox: { height: 300, marginHorizontal: -20, marginBottom: 12, backgroundColor: ui.surfaceFaint },
  map: {
    ...StyleSheet.absoluteFillObject },
  mapPinContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center" },
  errorText: { fontSize: 16, lineHeight: 23, color: ui.danger, marginBottom: 12 },
  resolvingRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  resolvingText: { fontSize: 14, color: ui.textSecondary },
  coordsText: { fontSize: 15, color: ui.textSecondary },
 }));
