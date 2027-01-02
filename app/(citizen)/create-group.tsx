import { useState, useEffect } from "react";
import { Alert, ScrollView } from "react-native";
import { Text } from "../../src/components/common/Text";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { CitizenShell } from "../../src/components/citizen/CitizenShell";
import { createCommunityGroup } from "../../src/auth/api";
import { ScreenTitle } from "../../src/components/common/ScreenTitle";
import { Slab } from "../../src/components/common/Slab";
import { Field } from "../../src/components/common/Field";
import { themed } from "../../src/theme/themed";
import { useTheme } from "../../src/theme/ThemeContext";

export default function CreateGroupScreen() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [radiusKm, setRadiusKm] = useState("2");
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locLoading, setLocLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== "granted") {
          Alert.alert("Permission denied", "Location permission is required to create a neighborhood group.");
          setLocLoading(false);
          return;
        }
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        setLocation({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude });
      } catch (e) {
        console.error(e);
        Alert.alert("Error", "Could not determine your current location.");
      } finally {
        setLocLoading(false);
      }
    })();
  }, []);

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert("Validation", "Please enter a group name.");
      return;
    }
    if (!location) {
      Alert.alert("Location", "We need your location to create the group.");
      return;
    }

    setLoading(true);
    try {
      const radius = parseFloat(radiusKm);
      const res = await createCommunityGroup({
        name: name.trim(),
        description: description.trim() || undefined,
        latitude: location.latitude,
        longitude: location.longitude,
        radiusKm: isNaN(radius) ? 2 : radius });

      Alert.alert("Success", "Your neighborhood group has been created!");
      router.replace(`/(citizen)/group/${res.group.id}`);
    } catch (e) {
      Alert.alert("Error", e instanceof Error ? e.message : "Failed to create group");
    } finally {
      setLoading(false);
    }
  };

  return (
    <CitizenShell>
      <StatusBar style="auto" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <ScreenTitle title="Start a group" back="/(citizen)/communities" />

        <Field label="Name" placeholder="Allen Avenue neighbours" value={name} onChangeText={setName} />
        <Field label="What is it for?" value={description} onChangeText={setDescription} multiline />
        <Field label="How far does it reach, in km?" hint="Members see reports from inside this distance first." keyboardType="decimal-pad" value={radiusKm} onChangeText={setRadiusKm} />
        <Text style={{ fontSize: 16, lineHeight: 23, color: locLoading || location ? ui.textSecondary : ui.danger, marginBottom: 16 }}>
          {locLoading ? "Finding where you are…" : location ? "The group will be centred on where you are now." : "We could not find where you are. Turn on location and try again."}
        </Text>
        <Slab label="Start group" trailing="arrow-forward" onPress={handleCreate} busy={loading} disabled={locLoading || !location} />
      </ScrollView>
    </CitizenShell>
  );
}

const useStyles = themed((ui) => ({
  container: { paddingHorizontal: 20, paddingBottom: 32 },
 }));
