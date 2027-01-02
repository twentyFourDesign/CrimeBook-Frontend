import { Alert, KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Field, TextLink } from "../../src/components/common/Field";
import { LinkRow } from "../../src/components/common/LinkRow";
import { DarkModeSetting, Fact, ProfileHead, Section, StatusStrip } from "../../src/components/common/ProfileParts";
import { ListState } from "../../src/components/common/ScreenTitle";
import { Slab } from "../../src/components/common/Slab";
import { sentenceCase } from "../../src/constants/labels";
import { useEffect, useState } from "react";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { PoliceShell } from "../../src/components/police/PoliceShell";
import { useAuth } from "../../src/auth/AuthContext";
import { fetchOfficerProfile, updateOfficerProfile, updateUsername, uploadCrimeMediaFile, fetchMyBadgesAndPoints } from "../../src/auth/api";
import { UserBadgeEntry } from "../../src/auth/types";
import { useAppDataCache } from "../../src/cache/AppDataCacheContext";
import { useCachedData } from "../../src/hooks/useCachedData";
import { useTheme } from "../../src/theme/ThemeContext";

export default function PoliceProfileScreen() {
  const { user, signOut, refreshUser } = useAuth();

  if (!user) return null;

  const { setOfficerProfile } = useAppDataCache();
  const { colors } = useTheme();

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [latInput, setLatInput] = useState("");
  const [lngInput, setLngInput] = useState("");
  const [gpsLoading, setGpsLoading] = useState(false);
  const [userBadges, setUserBadges] = useState<UserBadgeEntry[]>([]);
  const [username, setUsername] = useState("");
  const [savingUsername, setSavingUsername] = useState(false);

  const { data: profile, loading, revalidating, error, refresh } = useCachedData(
    "officerProfile",
    async () => { 
      const [{ profile: p }, badgesRes] = await Promise.all([
        fetchOfficerProfile(),
        fetchMyBadgesAndPoints().catch(() => ({ userBadges: [] }))
      ]);
      setUserBadges(badgesRes.userBadges);
      await refreshUser().catch(() => { }); 
      return p; 
    },
    setOfficerProfile
  );

  useEffect(() => {
    if (profile?.officerProfile?.currentLatitude) setLatInput(profile.officerProfile.currentLatitude.toString());
    if (profile?.officerProfile?.currentLongitude) setLngInput(profile.officerProfile.currentLongitude.toString());
    if (profile?.username) setUsername(profile.username);
  }, [profile]);

  const saveUsername = async () => {
    const trimmed = username.trim();
    if (!trimmed) {
      Alert.alert("Username required", "Enter a username to save.");
      return;
    }
    setSavingUsername(true);
    try {
      const res = await updateUsername(trimmed);
      setUsername(res.username);
      await refresh();
      Alert.alert("Saved", "Your username has been updated.");
    } catch (e) {
      Alert.alert("Save failed", e instanceof Error ? e.message : "Try again.");
    } finally {
      setSavingUsername(false);
    }
  };

  const pickAvatar = async () => {
    if (!profile) return;
    const lib = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!lib.granted) { Alert.alert("Permission needed", "Photo library access is required."); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (result.canceled || !result.assets[0]) return;
    setUploadingAvatar(true);
    try {
      const asset = result.assets[0];
      const uploaded = await uploadCrimeMediaFile({ uri: asset.uri, name: `avatar_${Date.now()}.jpg`, mimeType: asset.mimeType || "image/jpeg", folder: "avatars" });
      const res = await updateOfficerProfile({ avatarUrl: uploaded.url });
      setOfficerProfile(res.profile);
      await refreshUser();
    } catch (e) {
      Alert.alert("Upload failed", e instanceof Error ? e.message : "Try again.");
    } finally { setUploadingAvatar(false); }
  };

  const handleSaveLocation = async () => {
    const la = parseFloat(latInput.trim()); const lo = parseFloat(lngInput.trim());
    if (Number.isNaN(la) || Number.isNaN(lo)) { Alert.alert("Invalid Input", "Please enter valid coordinates."); return; }
    try {
      const res = await updateOfficerProfile({ currentLatitude: la, currentLongitude: lo });
      setOfficerProfile(res.profile);
      refreshUser().catch(() => {});
      Alert.alert("Success", "Patrol location updated.");
    } catch { Alert.alert("Update failed", "Could not save location."); }
  };

  const useGps = async () => {
    setGpsLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      const pos = await Location.getCurrentPositionAsync({});
      setLatInput(pos.coords.latitude.toString());
      setLngInput(pos.coords.longitude.toString());
    } finally {
      setGpsLoading(false);
    }
  };

  const op = profile?.officerProfile;
  const duty: [string, string | null | undefined][] = [
    ["Rank", op?.rank],
    ["Department", op?.department],
    ["Precinct", op?.precinct],
    ["Status", op?.patrolStatus ? sentenceCase(op.patrolStatus) : null],
    ["Email", profile?.email],
  ];

  return (
    <PoliceShell bleed>
      <StatusBar style="light" />
      <StatusStrip />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={88}>
        <ScrollView
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={revalidating} onRefresh={refresh} tintColor={colors.onFill} />}
        >
          <ProfileHead
            name={profile?.name ?? user.name}
            avatarUrl={profile?.avatarUrl}
            uploading={uploadingAvatar}
            onChangePhoto={pickAvatar}
            lines={[...(op?.badgeNumber ? [`Badge ${op.badgeNumber}`] : []), ...(profile ? [`@${username || profile.username}`] : [])]}
          />
          <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
            {loading || error ? <ListState loading={loading && !profile} error={error} onRetry={refresh} /> : null}
            <LinkRow
              icon="medal"
              title="Points and badges"
              detail={`${user.reputationPoints ?? 0} points, trust score ${(user.trustScore ?? 0).toFixed(0)}`}
              count={userBadges.length}
              onPress={() => router.push("/achievement-vault")}
            />

            <Section title="Duty">
              {duty.map(([label, value]) => (value ? <Fact key={label} label={label} value={value} /> : null))}
            </Section>

            <Section title="Where you are patrolling">
              <View style={{ flexDirection: "row", gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Field label="Latitude" value={latInput} onChangeText={setLatInput} keyboardType="decimal-pad" placeholder="6.5244" />
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Longitude" value={lngInput} onChangeText={setLngInput} keyboardType="decimal-pad" placeholder="3.3792" />
                </View>
              </View>
              <Slab label="Use where I am now" icon="locate" tone="quiet" onPress={useGps} busy={gpsLoading} style={{ marginBottom: 12 }} />
              <Slab label="Save location" onPress={handleSaveLocation} />
            </Section>

            <Section title="Account">
              <Field
                label="Username"
                value={username}
                onChangeText={(v) => setUsername(v.replace(/\s/g, "").toLowerCase())}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Slab label="Save username" onPress={saveUsername} busy={savingUsername} style={{ marginBottom: 20 }} />
              <DarkModeSetting />
              <TextLink
                label="Sign out"
                danger
                onPress={async () => {
                  await signOut();
                  router.replace("/(auth)/login");
                }}
              />
            </Section>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </PoliceShell>
  );
}
