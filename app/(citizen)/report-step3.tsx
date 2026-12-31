import { View, StyleSheet, ScrollView } from "react-native";
import { Slab } from "../../src/components/common/Slab";
import { Text, TextInput } from "../../src/components/common/Text";
import { CrimeBookLoader } from "../../src/components/common/CrimeBookLoader";
import { useRouter } from "expo-router";
import { useState } from "react";
import { MAP_DARK, MAP_LIGHT } from "../../src/theme/mapStyle";
import { StatusBar } from "expo-status-bar";
import { Icon } from "../../src/components/common/Icon";
import * as Location from "expo-location";
import MapView, { PROVIDER_GOOGLE, Region } from "react-native-maps";
import { useReportDraft } from "../../src/report/ReportDraftContext";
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
    latitude: draft.latitude || 3.3792, // Default to a center point or Lagos
    longitude: draft.longitude || 6.5244,
    latitudeDelta: 0.005,
    longitudeDelta: 0.005 });

  const reverseGeocode = async (lat: number, lng: number) => {
    const apiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey) return;
    try {
      const res = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`
      );
      const data = (await res.json()) as {
        status?: string;
        results?: Array<{ formatted_address?: string }>;
      };
      if (data.status === "OK" && data.results && data.results[0]?.formatted_address) {
        const addr = data.results[0].formatted_address;
        setLocation(addr);
        updateDraft({ locationText: addr, latitude: lat, longitude: lng });
      }
    } catch {
      // ignore
    }
  };

  return (
    <View style={styles.wrapper}>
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
          onChangeText={setLocation}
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

              let displayText = location.trim();
              const apiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
              if (!displayText && apiKey) {
                try {
                  const res = await fetch(
                    `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`
                  );
                  const data = (await res.json()) as {
                    status?: string;
                    results?: Array<{ formatted_address?: string }>;
                  };
                  if (data.status === "OK" && data.results && data.results[0]?.formatted_address) {
                    displayText = data.results[0].formatted_address;
                    setLocation(displayText);
                  }
                } catch {
                  // ignore reverse geocode error, still use lat/lng
                }
              }

              updateDraft({
                locationText: displayText || draft.locationText,
                latitude: lat,
                longitude: lng });
              setGpsLat(lat);
              setGpsLng(lng);
              setRegion({
                latitude: lat,
                longitude: lng,
                latitudeDelta: 0.005,
                longitudeDelta: 0.005 });
              reverseGeocode(lat, lng);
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
            onRegionChangeComplete={(newRegion) => {
              setRegion(newRegion);
              setGpsLat(newRegion.latitude);
              setGpsLng(newRegion.longitude);
              reverseGeocode(newRegion.latitude, newRegion.longitude);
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
              const apiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
              let lat: number | null = draft.latitude;
              let lng: number | null = draft.longitude;

              if (apiKey) {
                const encoded = encodeURIComponent(text);
                const res = await fetch(
                  `https://maps.googleapis.com/maps/api/geocode/json?address=${encoded}&key=${apiKey}`
                );
                const data = (await res.json()) as { status?: string; results?: Array<{ geometry?: { location?: { lat: number; lng: number } } }> };
                if (data.status === "OK" && data.results && data.results[0]?.geometry?.location) {
                  lat = data.results[0].geometry.location.lat;
                  lng = data.results[0].geometry.location.lng;
                } else if (!draft.latitude || !draft.longitude) {
                  setError("Couldn't auto-detect coordinates from this address. You can still continue.");
                }
              }

              updateDraft({
                locationText: text,
                latitude: lat ?? null,
                longitude: lng ?? null });
              router.push("/(citizen)/report-step4");
            } catch {
              if (!draft.latitude || !draft.longitude) {
                setError("Location lookup failed. You can still continue.");
              }
              updateDraft({ locationText: text });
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
    </View>
  );
}

const useStyles = themed((ui) => ({
  wrapper: { flex: 1, backgroundColor: ui.bg },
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
