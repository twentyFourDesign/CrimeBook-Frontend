import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, LayoutAnimation } from "react-native";
import { CrimeBookLoader } from "../../src/components/common/CrimeBookLoader";
import { LoadingState } from "../../src/components/common/LoadingState";
import { StatusBar } from "expo-status-bar";
import { Icon } from "../../src/components/common/Icon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Platform } from "react-native";
import MapView, { Heatmap, Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { CitizenShell } from "../../src/components/citizen/CitizenShell";
import { useRouter } from "expo-router";
import { fetchArchiveMap, fetchHeatmapReports, type ArchiveArea } from "../../src/auth/api";

type HeatmapPoint = { id: string; latitude: number; longitude: number; weight: number };

const NIGERIA = { latitude: 9.1, longitude: 8.7, latitudeDelta: 11, longitudeDelta: 12 };

export default function MapScreen() {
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
  const insets = useSafeAreaInsets();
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

  const gradient = {
    colors: [
      "rgba(0, 255, 255, 0)",
      "#00FFFF",  // rgba(0, 255, 255, 1)
      "#00BFFF",  // rgba(0, 191, 255, 1)
      "#007FFF",  // rgba(0, 127, 255, 1)
      "#003FFF",  // rgba(0, 63, 255, 1)
      "#0000FF",  // rgba(0, 0, 255, 1)
      "#FF0000",  // rgba(255, 0, 0, 1)
    ],
    startPoints: [0.01, 0.1, 0.3, 0.5, 0.7, 0.9, 1.0],
    colorMapSize: 256
  };

  const heatmapPoints = useMemo(() => {
    return points.map((p) => ({
      latitude: p.latitude,
      longitude: p.longitude,
      weight: p.weight }));
  }, [points]);

  return (
    <CitizenShell>
      <StatusBar style="dark" />
      <View style={styles.container}>
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFillObject}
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

        {/* Floating Header */}
        <View style={[styles.floatingHeader, { top: Math.max(insets.top, 10) }]}>
          <View style={styles.headerTopRow}>
            <View>
              <View style={styles.headerContent}>
                <Text style={styles.title}>{layer === "live" ? "Live Safety Map" : "Past incidents"}</Text>
                {(layer === "live" ? loading : !archive && !archiveError) && <CrimeBookLoader size="small" ballColor="#095497" />}
              </View>
              <Text style={styles.subtitle}>
                {layer === "archive"
                  ? archiveError
                    ? "Could not load the archive"
                    : `${archive?.total ?? 0} records, 2010 to now, from published sources`
                  : points.length > 0
                  ? `${points.length} incident${points.length === 1 ? "" : "s"} visible`
                  : "No recent incidents in this area"}
              </Text>
            </View>
            {layer === "live" && (
              <TouchableOpacity onPress={toggleFilters} style={styles.filterToggleButton}>
                <Icon name="filter" size={20} color={showFilters ? "#095497" : "#64748B"} />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.layerRow}>
            {([["live", "Live reports", showLive], ["archive", "Archive", showArchive]] as const).map(
              ([id, label, onPress]) => (
                <TouchableOpacity
                  key={id}
                  style={[styles.filterPill, layer === id && styles.filterPillActive]}
                  onPress={onPress}
                  accessibilityRole="button"
                  accessibilityState={{ selected: layer === id }}
                >
                  <Text style={[styles.filterPillText, layer === id && styles.filterPillTextActive]}>{label}</Text>
                </TouchableOpacity>
              )
            )}
          </View>
          {layer === "archive" && (
            <Text style={styles.subtitle}>
              Each circle is the middle of a state (large) or local government area (small), not the exact place.
              Tap one to read its records. The archive is incomplete.
            </Text>
          )}

          {showFilters && (
            <View style={styles.expandedFilters}>
              <Text style={styles.filterSectionTitle}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll} style={styles.filterRow}>
                {[
                  "all",
                  "homicide",
                  "assault",
                  "robbery",
                  "burglary",
                  "theft",
                  "vehicle_crime",
                  "arson",
                  "vandalism",
                  "drug_activity",
                  "fraud",
                  "cybercrime",
                  "kidnapping",
                  "missing_person",
                  "domestic_violence",
                  "harassment",
                  "stalking",
                  "traffic_crime",
                  "disturbance",
                  "suspicious_activity",
                  "weapon_violation",
                  "other"
                ].map((c) => {
                  const isActive = categoryFilter === c;
                  return (
                    <TouchableOpacity
                      key={c}
                      style={[styles.filterPill, isActive && styles.filterPillActive]}
                      onPress={() => setCategoryFilter(c)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.filterPillText, isActive && styles.filterPillTextActive]}>
                        {c === "all" ? "All" : c.replace("_", " ").replace(/\b\w/g, l => l.toUpperCase())}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={styles.filterSectionTitle}>Status</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll} style={styles.filterRow}>
                {[
                  { id: "active", label: "Active Cases" },
                  { id: "solved", label: "Solved" },
                  { id: "all", label: "Any" },
                ].map((s) => {
                  const isActive = statusFilter === s.id;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      style={[styles.filterPill, isActive && styles.filterPillActive]}
                      onPress={() => setStatusFilter(s.id)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.filterPillText, isActive && styles.filterPillTextActive]}>
                        {s.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={styles.filterSectionTitle}>Time</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll} style={styles.filterRow}>
                {["6h", "24h", "7d", "all"].map((t) => {
                  const isActive = timeFilter === t;
                  return (
                    <TouchableOpacity
                      key={t}
                      style={[styles.filterPill, isActive && styles.filterPillActive]}
                      onPress={() => setTimeFilter(t)}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.filterPillText, isActive && styles.filterPillTextActive]}>
                        {t === "all" ? "All Time" : `Last ${t}`}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}
        </View>

        {layer === "live" && error ? (
          <View style={styles.errorOverlay}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
      </View>
    </CitizenShell>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1 },
  floatingHeader: {
    position: "absolute",
    left: 20,
    right: 20,
    padding: 16,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 16,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: "rgba(226, 232, 240, 0.8)" },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between" },
  headerContent: {
    flexDirection: "row",
    alignItems: "center" },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1E293B" },
  subtitle: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 4,
    fontWeight: "500" },
  layerRow: { flexDirection: "row", gap: 8, marginTop: 12 },
  archiveMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#0F766E",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center" },
  archiveMarkerSmall: { width: 28, height: 28, borderRadius: 14 },
  archiveMarkerText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  filterToggleButton: {
    padding: 8,
    backgroundColor: "#F1F5F9",
    borderRadius: 12 },
  expandedFilters: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    paddingTop: 12 },
  filterSectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94A3B8",
    textTransform: "uppercase",
    marginBottom: 8,
    letterSpacing: 0.5 },
  filterRow: {
    marginBottom: 16 },
  filterScroll: {
    gap: 8,
    paddingRight: 20 },
  filterPill: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    backgroundColor: "#F1F5F9",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "transparent" },
  filterPillActive: {
    backgroundColor: "#EFF6FF",
    borderColor: "#095497" },
  filterPillText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#475569" },
  filterPillTextActive: {
    color: "#095497" },
  errorOverlay: {
    position: "absolute",
    top: 90,
    alignSelf: "center",
    paddingVertical: 6,
    paddingHorizontal: 16,
    backgroundColor: "#FEF2F2",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FEE2E2" },
  errorText: {
    color: "#B91C1C",
    fontSize: 12,
    fontWeight: "500" } });
