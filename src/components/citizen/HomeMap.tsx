import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import * as Location from "expo-location";
import MapView, { Heatmap, Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { useRouter } from "expo-router";
import { fetchHeatmapReports } from "../../auth/api";
import type { MyReportItem } from "../../auth/types";
import { crimeIcon } from "../../constants/crimeIcons";
import { useTheme } from "../../theme/ThemeContext";
import { HEAT_DARK, HEAT_LIGHT, MAP_DARK, MAP_LIGHT } from "../../theme/mapStyle";
import { MapMarker } from "../common/MapMarker";

const LAGOS = { latitude: 6.5244, longitude: 3.3792 };
const SPAN = 0.08;

type Point = { latitude: number; longitude: number; weight: number };

/**
 * The map behind the home screen. Other people's reports only ever show as heat, never as pins,
 * so nobody's exact report can be picked out. Pins are the user's own reports.
 */
export function HomeMap({ reports }: { reports: MyReportItem[] }) {
  const router = useRouter();
  const { isDark } = useTheme();
  const mapRef = useRef<MapView>(null);
  const [here, setHere] = useState<{ latitude: number; longitude: number } | null>(null);
  const [heat, setHeat] = useState<Point[]>([]);

  const mine = reports
    .slice(0, 5)
    .filter((r): r is MyReportItem & { latitude: number; longitude: number } => r.latitude != null && r.longitude != null);

  useEffect(() => {
    // Uses the location only if it was already allowed. The home screen never asks for it.
    Location.getForegroundPermissionsAsync()
      .then((p) => (p.granted ? Location.getLastKnownPositionAsync() : null))
      .then((pos) => pos && setHere({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }))
      .catch(() => null);
  }, []);

  const centre = here ?? (mine[0] ? { latitude: mine[0].latitude, longitude: mine[0].longitude } : LAGOS);
  const { latitude, longitude } = centre;

  useEffect(() => {
    mapRef.current?.animateToRegion({ latitude, longitude, latitudeDelta: SPAN, longitudeDelta: SPAN }, 300);
    let live = true;
    fetchHeatmapReports({
      time: "",
      ne: `${latitude + SPAN},${longitude + SPAN}`,
      sw: `${latitude - SPAN},${longitude - SPAN}`,
      status: "all",
      category: "all",
    })
      .then((r) => live && setHeat(r.incidents ?? []))
      .catch(() => null);
    return () => {
      live = false;
    };
  }, [latitude, longitude]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        provider={PROVIDER_GOOGLE}
        customMapStyle={isDark ? MAP_DARK : MAP_LIGHT}
        initialRegion={{ latitude, longitude, latitudeDelta: SPAN, longitudeDelta: SPAN }}
        scrollEnabled={false}
        zoomEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
      >
        {heat.length > 0 ? <Heatmap points={heat} radius={40} opacity={0.8} gradient={isDark ? HEAT_DARK : HEAT_LIGHT} /> : null}
        {mine.map((r) => (
          <Marker key={r.id} coordinate={{ latitude: r.latitude, longitude: r.longitude }} anchor={{ x: 0, y: 1 }}>
            <MapMarker icon={crimeIcon(r.crimeCategory)} />
          </Marker>
        ))}
      </MapView>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={() => router.push("/(citizen)/map")}
        accessibilityRole="button"
        accessibilityLabel="Open the crime map"
      />
    </View>
  );
}
