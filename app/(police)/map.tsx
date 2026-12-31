import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LayoutAnimation, Platform } from "react-native";
import { MapFilters, MapPanel } from "../../src/components/common/MapPanel";
import { HEAT_DARK, HEAT_LIGHT, MAP_DARK, MAP_LIGHT } from "../../src/theme/mapStyle";
import { MapMarker } from "../../src/components/common/MapMarker";
import { crimeIcon } from "../../src/constants/crimeIcons";
import { crimeLabel } from "../../src/constants/labels";
import { StatusBar } from "expo-status-bar";
import MapView, { Heatmap, Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { PoliceShell } from "../../src/components/police/PoliceShell";
import { fetchPoliceIncidentsForMap } from "../../src/auth/api";
import { useAppDataCache } from "../../src/cache/AppDataCacheContext";
import { useRouter } from "expo-router";
import { useTheme } from "../../src/theme/ThemeContext";

export default function PoliceMapScreen() {
  const { isDark } = useTheme();
  const router = useRouter();
  const { setPoliceIncidents } = useAppDataCache();

  const mapRef = useRef<MapView>(null);
  const [timeFilter, setTimeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [revalidating, setRevalidating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleFilters = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setShowFilters(!showFilters);
  };

  const fetchData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRevalidating(true);
    try {
      let ne, sw;
      if (mapRef.current) {
        try {
          const bounds = await mapRef.current.getMapBoundaries();
          ne = `${bounds.northEast.latitude},${bounds.northEast.longitude}`;
          sw = `${bounds.southWest.latitude},${bounds.southWest.longitude}`;
        } catch (boundsErr) { }
      }

      const res = await fetchPoliceIncidentsForMap({ time: timeFilter !== "all" ? timeFilter : "", ne, sw, status: statusFilter, category: categoryFilter });
      setIncidents(res.incidents ?? []);
      setError(null);
    } catch (err: any) {
      console.warn("Heatmap fetch error:", err);
      if (!incidents.length) setError("Failed to sync incidents");
    } finally {
      setLoading(false);
      setRevalidating(false);
    }
  }, [timeFilter, statusFilter, categoryFilter, incidents.length]);

  useEffect(() => {
    setLoading(true);
    fetchData();

    const interval = setInterval(() => {
      fetchData(true);
    }, 10000);

    return () => clearInterval(interval);
  }, [fetchData]);

  const onRegionChangeComplete = () => {
    fetchData(true);
  };


  const initialRegion = useMemo(() => {
    if (!incidents || incidents.length === 0) {
      return {
        latitude: 6.5244,
        longitude: 3.3792,
        latitudeDelta: 0.1,
        longitudeDelta: 0.1 };
    }
    const first = incidents[0];
    return {
      latitude: first.latitude,
      longitude: first.longitude,
      latitudeDelta: 0.05,
      longitudeDelta: 0.05 };
  }, [incidents]);

  const heatmapPoints = useMemo(
    () =>
      (incidents ?? []).map((i) => ({
        latitude: i.latitude,
        longitude: i.longitude,
        weight: 1 })),
    [incidents]
  );

  const total = incidents?.length ?? 0;

  return (
    <PoliceShell>
      <StatusBar style={isDark ? "light" : "dark"} />
      <MapPanel
        title="Incident map"
        subtitle={error ? error : `${total} ${total === 1 ? "incident" : "incidents"} in this area`}
        busy={loading || revalidating}
        filtersOpen={showFilters}
        onFilters={toggleFilters}
      >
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
        provider={PROVIDER_GOOGLE}
        initialRegion={initialRegion}
        customMapStyle={isDark ? MAP_DARK : MAP_LIGHT}
        showsMyLocationButton
        showsUserLocation
        onRegionChangeComplete={onRegionChangeComplete}
      >
        {heatmapPoints.length > 0 && (
          <Heatmap
            points={heatmapPoints}
            radius={Platform.OS === "ios" ? 40 : 20}
            opacity={0.6}
            gradient={isDark ? HEAT_DARK : HEAT_LIGHT}
          />
        )}
        {incidents.slice(0, 50).map((i) => (
          <Marker
            key={i.id}
            coordinate={{ latitude: i.latitude, longitude: i.longitude }}
            anchor={{ x: 0, y: 1 }}
            accessibilityLabel={`${crimeLabel(i)}, ${i.locationLabel || i.locationAddress || "location unknown"}`}
            onPress={() => router.push({ pathname: "/(police)/incident-report", params: { id: i.id } })}
          >
            <MapMarker icon={crimeIcon(i.crimeCategory)} size={40} />
          </Marker>
        ))}
      </MapView>
    </PoliceShell>
  );
}
