import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LayoutAnimation, Platform, View } from "react-native";
import { Text } from "../../src/components/common/Text";
import { Choices, MapFilters, MapPanel } from "../../src/components/common/MapPanel";
import { HEAT_DARK, HEAT_LIGHT, MAP_DARK, MAP_LIGHT } from "../../src/theme/mapStyle";
import { StatusBar } from "expo-status-bar";
import MapView, { Heatmap, Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { CitizenShell } from "../../src/components/citizen/CitizenShell";
import { useRouter } from "expo-router";
import { fetchArchiveMap, fetchHeatmapReports, type ArchiveArea } from "../../src/auth/api";
import { themed } from "../../src/theme/themed";
import { useTheme } from "../../src/theme/ThemeContext";

type HeatmapPoint = { id: string; latitude: number; longitude: number; weight: number };

const NIGERIA = { latitude: 9.1, longitude: 8.7, latitudeDelta: 11, longitudeDelta: 12 };

export default function MapScreen() {
  const styles = useStyles();
  const { isDark } = useTheme();
  if (Platform.OS === "web") {
    return (
      <CitizenShell>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Text>Live Heatmap is not supported on the web platform.</Text>
          <Text>Please test on an iOS or Android device/simulator.</Text>
        </View>
      </CitizenShell>
    );
  }
  const mapRef = useRef<MapView>(null);
  const [timeFilter, setTimeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [points, setPoints] = useState<HeatmapPoint[]>([]);
  const router = useRouter();
  const [layer, setLayer] = useState<"live" | "archive">("live");
  const [archive, setArchive] = useState<{ total: number; areas: ArchiveArea[] } | null>(null);
  const [archiveError, setArchiveError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const showArchive = async () => {
    setLayer("archive");
    setShowFilters(false);
    mapRef.current?.animateToRegion(NIGERIA, 600);
    setArchiveError(false);
    try {
      setArchive(await fetchArchiveMap());
    } catch {
      setArchiveError(true);
    }
  };

  const showLive = () => {
    setLayer("live");
    mapRef.current?.animateToRegion(initialRegion, 600);
  };

  const toggleFilters = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setShowFilters(!showFilters);
  };

  const fetchData = useCallback(async () => {
    try {
      let ne, sw;
      if (mapRef.current) {
        try {
          const bounds = await mapRef.current.getMapBoundaries();
          ne = `${bounds.northEast.latitude},${bounds.northEast.longitude}`;
          sw = `${bounds.southWest.latitude},${bounds.southWest.longitude}`;
        } catch (boundsErr) {
          // Sometimes getMapBoundaries throws if map isn't fully laid out yet
        }
      }

      const res = await fetchHeatmapReports({ time: timeFilter !== "all" ? timeFilter : "", ne, sw, status: statusFilter, category: categoryFilter });
      setPoints(res.incidents ?? []);
      setError(null);
    } catch (err: any) {
      console.warn("Heatmap fetch error:", err);
      // We don't overwrite points on polling error to avoid flashing an empty map
      setError("Syncing...");
    } finally {
      setLoading(false);
    }
  }, [timeFilter, statusFilter, categoryFilter]);

  // Initial fetch and continuous polling
  useEffect(() => {
    if (layer !== "live") return;
    setLoading(true);
    fetchData();

    // Every 10 seconds poll for new bounds and new reports
    const interval = setInterval(() => {
      fetchData();
    }, 10000);

    return () => clearInterval(interval);
  }, [fetchData, layer]);

  // Refetch when map is moved/panned so we fetch data in new bounds
  const onRegionChangeComplete = () => {
    if (layer === "live") fetchData();
  };

  const initialRegion = {
    latitude: 6.5244,
    longitude: 3.3792,
    latitudeDelta: 0.15,
    longitudeDelta: 0.15 };

  const gradient = isDark ? HEAT_DARK : HEAT_LIGHT;

  const heatmapPoints = useMemo(() => {
    return points.map((p) => ({
      latitude: p.latitude,
      longitude: p.longitude,
      weight: p.weight }));
  }, [points]);

  return (
    <CitizenShell>
      <StatusBar style={isDark ? "light" : "dark"} />
      <MapPanel
        back
        title={layer === "live" ? "Crime map" : "Past incidents"}
        subtitle={
          layer === "archive"
            ? archiveError
              ? "Could not load past incidents"
              : `${archive?.total ?? 0} records, 2010 to now, from published sources`
            : error
            ? "Reconnecting…"
            : points.length > 0
            ? `${points.length} recent ${points.length === 1 ? "report" : "reports"} in this area. Darker means more.`
            : "No recent reports in this area"
        }
        busy={layer === "live" ? loading : !archive && !archiveError}
        filtersOpen={showFilters}
        onFilters={layer === "live" ? toggleFilters : undefined}
      >
        <View style={{ marginTop: 12 }}>
          <Choices
            options={[
              { id: "live", label: "Live reports" },
              { id: "archive", label: "Past incidents" },
            ]}
            value={layer}
            onChange={(id) => (id === "live" ? showLive() : showArchive())}
          />
        </View>
        {layer === "archive" ? (
          <Text style={styles.note}>
            Each circle is the middle of a state (large) or local government area (small), not the exact place.
            Tap one to read its records. The archive is incomplete.
          </Text>
        ) : null}
        {showFilters ? (
          <MapFilters
            category={categoryFilter}
            status={statusFilter}
            time={timeFilter}
            onCategory={setCategoryFilter}
            onStatus={setStatusFilter}
            onTime={setTimeFilter}
          />
        ) : null}
      </MapPanel>

      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        customMapStyle={isDark ? MAP_DARK : MAP_LIGHT}
        provider={PROVIDER_GOOGLE}
        initialRegion={initialRegion}
        onRegionChangeComplete={onRegionChangeComplete}
      >
        {layer === "live" && heatmapPoints.length > 0 && (
          <Heatmap
            points={heatmapPoints}
            radius={40}
            opacity={0.8}
            gradient={gradient}
          />
        )}
        {layer === "archive" &&
          archive?.areas.map((a) => (
            <Marker
              key={a.key}
              coordinate={{ latitude: a.latitude, longitude: a.longitude }}
              anchor={{ x: 0.5, y: 0.5 }}
              zIndex={a.level === "LGA" ? 2 : 1}
              accessibilityLabel={`${a.name}, ${a.count} archive ${a.count === 1 ? "record" : "records"}`}
              onPress={() =>
                router.push({
                  pathname: "/(citizen)/crime-archive",
                  params: { state: a.state, lga: a.level === "LGA" ? a.name : "none" },
                })
              }
            >
              <View style={[styles.archiveMarker, a.level === "LGA" && styles.archiveMarkerSmall]}>
                <Text style={styles.archiveMarkerText}>{a.count}</Text>
              </View>
            </Marker>
          ))}
      </MapView>
    </CitizenShell>
  );
}

const useStyles = themed((ui) => ({
  note: { fontSize: 15, lineHeight: 21, color: ui.textSecondary, marginTop: 12 },
  archiveMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: ui.line,
    borderWidth: 2,
    borderColor: ui.onLine,
    alignItems: "center",
    justifyContent: "center",
  },
  archiveMarkerSmall: { width: 28, height: 28, borderRadius: 14 },
  archiveMarkerText: { color: ui.onLine, fontSize: 15, fontWeight: "700" },
}));
