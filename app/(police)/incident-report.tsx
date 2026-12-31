import { StatusBar } from "expo-status-bar";
import {
  Image,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from "react-native";
import { Text } from "../../src/components/common/Text";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { useCallback, useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Icon } from "../../src/components/common/Icon";
import { PoliceShell } from "../../src/components/police/PoliceShell";
import { fetchPoliceIncidentDetail, takePoliceIncident } from "../../src/auth/api";
import type { ReportDetailPayload, ReportMediaItem } from "../../src/auth/types";
import { crimeIcon } from "../../src/constants/crimeIcons";
import { MapMarker } from "../../src/components/common/MapMarker";
import { Fact, Section } from "../../src/components/common/ProfileParts";
import { ListState, ScreenTitle } from "../../src/components/common/ScreenTitle";
import { Slab } from "../../src/components/common/Slab";
import { crimeLabel, dateTime, sentenceCase, statusLabel } from "../../src/constants/labels";
import { MAP_DARK, MAP_LIGHT } from "../../src/theme/mapStyle";
import { ForensicBreakdown } from "../../src/components/report/ForensicBreakdown";
import { themed } from "../../src/theme/themed";
import { useTheme } from "../../src/theme/ThemeContext";

function openDirectionsTo(lat: number, lng: number) {
  const apple = `http://maps.apple.com/?daddr=${lat},${lng}`;
  const googleWeb = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  const androidNav = `google.navigation:q=${lat},${lng}`;
  const url =
    Platform.OS === "ios" ? apple : Platform.OS === "android" ? androidNav : googleWeb;
  Linking.openURL(url).catch(() => {
    Linking.openURL(googleWeb).catch(() => null);
  });
}

function MediaTile({ m }: { m: ReportMediaItem }) {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const icon = m.mediaType === "VIDEO" ? "videocam" : m.mediaType === "AUDIO" || m.mediaType === "STATEMENT" ? "mic" : "document";
  return (
    <Pressable
      style={styles.tile}
      onPress={() => Linking.openURL(m.fileUrl).catch(() => null)}
      accessibilityRole="button"
      accessibilityLabel={`Open ${m.fileName}`}
    >
      {m.mediaType === "PHOTO" ? (
        <Image source={{ uri: m.thumbnailUrl || m.fileUrl }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
      ) : (
        <>
          <Icon name={icon} size={30} color={ui.accent} />
          <Text style={styles.tileText}>{sentenceCase(m.mediaType)}</Text>
        </>
      )}
    </Pressable>
  );
}

export default function IncidentReport() {
  const styles = useStyles();
  const { colors: ui, isDark } = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [incident, setIncident] = useState<ReportDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [taking, setTaking] = useState(false);

  const load = useCallback(
    async (mode?: "refresh") => {
      if (!id) return;
      setError(null);
      if (mode === "refresh") setRefreshing(true);
      else setLoading(true);
      try {
        const res = await fetchPoliceIncidentDetail(String(id));
        setIncident(res.report);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load incident");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id]
  );

  useEffect(() => {
    load();
  }, [load]);


  const accept = async () => {
  if (!id || taking) return;
  setTaking(true);
  try {
    const res = await takePoliceIncident(String(id));
    router.replace({
      pathname: "/(police)/investigation/[id]",
      params: { id: res.caseId } });
  } catch (e) {
    setError(e instanceof Error ? e.message : "Could not accept case");
  } finally {
    setTaking(false);
  }
};

  const place = incident ? incident.locationLabel || incident.locationAddress : null;
  const files = incident?.media ?? [];

  return (
    <PoliceShell>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load("refresh")} tintColor={ui.accent} />}
      >
        <ScreenTitle title={incident ? crimeLabel(incident) : "Incident"} subtitle={place ?? undefined} back="/(police)/incidents" />
        {(loading && !incident) || error ? <ListState loading={loading} error={error} onRetry={() => load()} /> : null}

        {incident ? (
          <>
            <Text style={styles.body}>{incident.description}</Text>
            <View style={{ marginTop: 20 }}>
              <Fact label="Status" value={statusLabel(incident.status)} />
              <Fact label="When" value={incident.isHappeningNow ? "Happening now" : dateTime(incident.incidentTime)} />
              <Fact label="Confirmed by" value={`${incident.communityConfirmCount} ${incident.communityConfirmCount === 1 ? "person" : "people"}`} />
              {incident.caseNumber ? <Fact label="Case" value={incident.caseNumber} /> : null}
            </View>

            <View style={styles.map}>
              <MapView
                style={{ flex: 1 }}
                provider={Platform.OS === "android" ? PROVIDER_GOOGLE : undefined}
                customMapStyle={isDark ? MAP_DARK : MAP_LIGHT}
                scrollEnabled={false}
                zoomEnabled={false}
                initialRegion={{ latitude: incident.latitude, longitude: incident.longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
              >
                <Marker coordinate={{ latitude: incident.latitude, longitude: incident.longitude }}>
                  <MapMarker icon={crimeIcon(incident.crimeCategory)} />
                </Marker>
              </MapView>
            </View>
            <View style={{ marginHorizontal: -20, gap: 4 }}>
              <Slab label="Directions" icon="navigate" tone="quiet" onPress={() => openDirectionsTo(incident.latitude, incident.longitude)} />
              <Slab label="Take this case" icon="shield-checkmark" trailing="arrow-forward" onPress={accept} busy={taking} />
            </View>

            <Section title="Files">
              {files.length ? (
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
                  {files.map((m) => (
                    <MediaTile key={m.id} m={m} />
                  ))}
                </View>
              ) : (
                <Text style={{ fontSize: 17, color: ui.textSecondary }}>The reporter added no files.</Text>
              )}
            </Section>

            {incident.authenticityAnalysis ? (
              <Section title="Automatic checks">
                <ForensicBreakdown analysis={incident.authenticityAnalysis} detailed />
              </Section>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </PoliceShell>
  );
}

const useStyles = themed((ui) => ({
  body: { fontSize: 18, lineHeight: 28 },
  map: { height: 240, marginHorizontal: -20, marginTop: 12 },
  tile: { width: 108, height: 108, backgroundColor: ui.surfaceFaint, alignItems: "center", justifyContent: "center", gap: 6 },
  tileText: { fontSize: 15, fontWeight: "700" },
}));
