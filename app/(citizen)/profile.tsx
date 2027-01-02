import { Alert, KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Field, TextLink } from "../../src/components/common/Field";
import { LinkRow } from "../../src/components/common/LinkRow";
import { DarkModeSetting, ProfileHead, Section, Setting, StatusStrip } from "../../src/components/common/ProfileParts";
import { ListState } from "../../src/components/common/ScreenTitle";
import { Slab } from "../../src/components/common/Slab";
import { Text } from "../../src/components/common/Text";
import { useCallback, useState } from "react";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { CitizenShell } from "../../src/components/citizen/CitizenShell";
import {
  fetchCitizenProfile,
  fetchMyBadgesAndPoints,
  fetchPrivacySettings,
  updateCitizenProfile,
  updatePrivacySettings,
  uploadCrimeMediaFile,
  fetchMyInvites,
  fetchMyReports } from "../../src/auth/api";
import type { CitizenProfilePayload, UserBadgeEntry, GroupInvite, MyReportItem } from "../../src/auth/types";
import { useAuth } from "../../src/auth/AuthContext";
import { useAppDataCache } from "../../src/cache/AppDataCacheContext";
import { useCachedData } from "../../src/hooks/useCachedData";
import { useTheme } from "../../src/theme/ThemeContext";

export default function ProfileScreen() {
  const { colors: ui } = useTheme();
  const router = useRouter();
  const { user, signOut, refreshUser } = useAuth();

  if (!user) return null;

  const { setCitizenProfile } = useAppDataCache();

  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [savingHome, setSavingHome] = useState(false);
  const [userBadges, setUserBadges] = useState<UserBadgeEntry[]>([]);
  const [privacyAnonymous, setPrivacyAnonymous] = useState(false);
  const [privacyApproxLocation, setPrivacyApproxLocation] = useState(false);
  const [privacyLoading, setPrivacyLoading] = useState(false);
  const [invites, setInvites] = useState<GroupInvite[]>([]);
  const [myReports, setMyReports] = useState<MyReportItem[]>([]);

  // Form states
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [homeAddress, setHomeAddress] = useState("");
  const [homeLat, setHomeLat] = useState("");
  const [homeLng, setHomeLng] = useState("");
  const [occupation, setOccupation] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState("en");

  const applyProfileToForm = useCallback((p: CitizenProfilePayload) => {
    setName(p.name);
    setUsername(p.username);
    setPhone(p.phone ?? "");
    setCity(p.city ?? "");
    const cp = p.citizenProfile;
    setHomeAddress(cp?.homeAddress ?? "");
    setHomeLat(cp?.homeLatitude != null ? String(cp.homeLatitude) : "");
    setHomeLng(cp?.homeLongitude != null ? String(cp.homeLongitude) : "");
    setOccupation(cp?.occupation ?? "");
    setPreferredLanguage(cp?.preferredLanguage ?? "en");
  }, []);

  const {
    data: profile,
    loading,
    revalidating,
    error,
    refresh
  } = useCachedData(
    "citizenProfile",
    async () => {
      const [{ profile: p }, badgesRes, privRes, invitesRes, reportsRes] = await Promise.all([
        fetchCitizenProfile(),
        fetchMyBadgesAndPoints().catch(() => ({ userBadges: [], reputationPoints: 0 })),
        fetchPrivacySettings().catch(() => null),
        fetchMyInvites().catch(() => ({ invites: [] })),
        fetchMyReports().catch(() => ({ reports: [] })),
      ]);

      // Side effects for non-cached states (UI only)
      setUserBadges(badgesRes.userBadges);
      if (privRes?.settings) {
        setPrivacyAnonymous(privRes.settings.defaultAnonymousReporting);
        setPrivacyApproxLocation(privRes.settings.locationPrecision === "approximate");
      }
      setInvites(invitesRes.invites);
      setMyReports(reportsRes.reports);
      applyProfileToForm(p);
      refreshUser().catch(() => { });

      return p;
    },
    setCitizenProfile
  );

  const pickAvatar = async () => {
    const lib = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!lib.granted) {
      Alert.alert("Permission needed", "Photo library access is required.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85 });
    if (result.canceled || !result.assets[0]) return;

    setUploadingAvatar(true);
    try {
      const asset = result.assets[0];
      const fileName = asset.fileName ?? `avatar_${Date.now()}.jpg`;
      const mime = asset.mimeType ?? "image/jpeg";
      const uploaded = await uploadCrimeMediaFile({
        uri: asset.uri,
        name: fileName,
        mimeType: mime,
        folder: "avatars" });
      const res = await updateCitizenProfile({ avatarUrl: uploaded.url });
      setCitizenProfile(res.profile);
      refreshUser().catch(() => {});
    } catch (e) {
      Alert.alert("Upload failed", e instanceof Error ? e.message : "Try again.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const parseHomeCoords = (): { homeLatitude: number | null; homeLongitude: number | null } | null => {
    const latTrim = homeLat.trim();
    const lngTrim = homeLng.trim();
    if (latTrim === "" && lngTrim === "") {
      return { homeLatitude: null, homeLongitude: null };
    }
    const la = parseFloat(latTrim);
    const lo = parseFloat(lngTrim);
    if (Number.isNaN(la) || Number.isNaN(lo)) {
      return null;
    }
    return { homeLatitude: la, homeLongitude: lo };
  };

  const onSaveHomeLocation = async () => {
    const coords = parseHomeCoords();
    if (coords === null) {
      Alert.alert("Location", "Enter valid home latitude and longitude, or leave both blank to clear.");
      return;
    }
    try {
      setSavingHome(true);
      const res = await updateCitizenProfile({
        homeAddress: homeAddress.trim() || null,
        homeLatitude: coords.homeLatitude,
        homeLongitude: coords.homeLongitude });
      setCitizenProfile(res.profile);
      const cp = res.profile.citizenProfile;
      setHomeLat(cp?.homeLatitude != null ? String(cp.homeLatitude) : "");
      setHomeLng(cp?.homeLongitude != null ? String(cp.homeLongitude) : "");
      refreshUser().catch(() => {});
      Alert.alert("Saved", "Home location has been updated.");
    } catch (e) {
      Alert.alert("Save failed", e instanceof Error ? e.message : "Try again.");
    } finally {
      setSavingHome(false);
    }
  };

  const onSave = async () => {
    const coords = parseHomeCoords();
    if (coords === null) {
      Alert.alert("Location", "Enter valid home latitude and longitude, or leave both blank.");
      return;
    }
    const { homeLatitude, homeLongitude } = coords;

    try {
      setSaving(true);
      const res = await updateCitizenProfile({
        name: name.trim(),
        username: username.trim(),
        phone: phone.trim() || null,
        city: city.trim() || null,
        homeAddress: homeAddress.trim() || null,
        homeLatitude,
        homeLongitude,
        occupation: occupation.trim() || null,
        preferredLanguage: preferredLanguage.trim() || "en" });
      setCitizenProfile(res.profile);
      refreshUser().catch(() => {});
      Alert.alert("Saved", "Your profile has been updated.");
    } catch (e) {
      Alert.alert("Save failed", e instanceof Error ? e.message : "Try again.");
    } finally {
      setSaving(false);
    }
  };

  const useGps = async () => {
    setGpsLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Location permission",
          "Allow location access to fill your home coordinates, or enter them manually."
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High });
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      setHomeLat(lat.toFixed(6));
      setHomeLng(lng.toFixed(6));
    } catch {
      Alert.alert("Location", "Could not fetch your current location. Try again.");
    } finally {
      setGpsLoading(false);
    }
  };

  const changeAnonymous = async (v: boolean) => {
    setPrivacyAnonymous(v);
    try {
      setPrivacyLoading(true);
      await updatePrivacySettings({ defaultAnonymousReporting: v });
    } catch (e) {
      setPrivacyAnonymous(!v);
      Alert.alert("Error", e instanceof Error ? e.message : "Could not save");
    } finally {
      setPrivacyLoading(false);
    }
  };

  const changeApprox = async (v: boolean) => {
    setPrivacyApproxLocation(v);
    try {
      setPrivacyLoading(true);
      await updatePrivacySettings({
        locationPrecision: v ? "approximate" : "exact" });
    } catch (e) {
      setPrivacyApproxLocation(!v);
      Alert.alert("Error", e instanceof Error ? e.message : "Could not save");
    } finally {
      setPrivacyLoading(false);
    }
  };

  const pendingInvites = invites.filter((i) => i.status === "PENDING" || !i.status).length;
  const verified = user.identityVerificationStatus === "approved";
  const inReview = user.identityVerificationStatus === "pending";

  return (
    <CitizenShell bleed>
      <StatusBar style="light" />
      <StatusStrip />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={88}>
        <ScrollView
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={revalidating} onRefresh={refresh} tintColor={ui.onFill} />}
        >
          <ProfileHead
            name={profile?.name ?? user.name}
            avatarUrl={profile?.avatarUrl}
            uploading={uploadingAvatar}
            onChangePhoto={pickAvatar}
            lines={[
              ...(profile ? [`@${username || profile.username}`] : []),
              verified ? "Verified community member" : inReview ? "Identity check in progress" : "Not verified yet",
            ]}
          />

          <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
            {loading || error ? <ListState loading={loading && !profile} error={error} onRetry={refresh} /> : null}

            <LinkRow icon="document-text" title="Your reports" count={myReports.length} onPress={() => router.push("/(citizen)/my-reports")} />
            <LinkRow icon="newspaper" title="Security reports" detail="Crimes reported near your home, daily, weekly or monthly" onPress={() => router.push("/(citizen)/security-reports")} />
            <LinkRow icon="people" title="Group invites" count={pendingInvites} onPress={() => router.push("/(citizen)/invites")} />
            <LinkRow
              icon="medal"
              title="Points and badges"
              detail={profile ? `${profile.reputationPoints} points, trust score ${profile.trustScore.toFixed(0)}` : undefined}
              count={userBadges.length}
              onPress={() => router.push("/achievement-vault")}
            />
            <LinkRow icon="key" title="SOS settings" detail="Safety PIN, duress code and trusted contacts" onPress={() => router.push("/(citizen)/sos-pins")} />
            {verified || inReview ? null : (
              <LinkRow icon="shield-checkmark" title="Verify who you are" detail="Lets you confirm other people's reports" onPress={() => router.push("/(auth)/verify/citizen-step1")} />
            )}

            {profile ? (
              <>
                <Section title="Privacy and display">
                  <Setting label="Leave my name out of reports" detail="You can change this on each report" value={privacyAnonymous} onChange={changeAnonymous} disabled={privacyLoading} />
                  <Setting label="Share only my approximate location" value={privacyApproxLocation} onChange={changeApprox} disabled={privacyLoading} />
                  <DarkModeSetting />
                </Section>

                <Section title="Your details">
                  <Field label="Name" value={name} onChangeText={setName} />
                  <Field
                    label="Username"
                    hint="3 to 30 characters. Letters, numbers and underscores only."
                    value={username}
                    onChangeText={(v) => setUsername(v.replace(/\s/g, "").toLowerCase())}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <Field label="Email" value={profile.email} editable={false} />
                  <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
                  <Field label="City" value={city} onChangeText={setCity} />
                  <Field label="Occupation" value={occupation} onChangeText={setOccupation} />
                  <Field label="Preferred language" value={preferredLanguage} onChangeText={setPreferredLanguage} placeholder="For example, en" autoCapitalize="none" />
                  <Slab label="Save details" onPress={onSave} busy={saving} />
                </Section>

                <Section title="Home">
                  <Text style={{ fontSize: 16, lineHeight: 24, color: ui.textSecondary, marginBottom: 16 }}>
                    Optional. Used for alerts near you, and never shown to the public.
                  </Text>
                  <Field label="Address" value={homeAddress} onChangeText={setHomeAddress} multiline />
                  <View style={{ flexDirection: "row", gap: 12 }}>
                    <View style={{ flex: 1 }}>
                      <Field label="Latitude" value={homeLat} onChangeText={setHomeLat} placeholder="6.52" keyboardType="decimal-pad" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Field label="Longitude" value={homeLng} onChangeText={setHomeLng} placeholder="3.37" keyboardType="decimal-pad" />
                    </View>
                  </View>
                  <Slab label="Use where I am now" icon="locate" tone="quiet" onPress={useGps} busy={gpsLoading} disabled={savingHome} style={{ marginBottom: 12 }} />
                  <Slab label="Save home" onPress={onSaveHomeLocation} busy={savingHome} disabled={gpsLoading} />
                </Section>
              </>
            ) : null}

            <View style={{ marginTop: 28 }}>
              <TextLink
                label="Sign out"
                danger
                onPress={async () => {
                  await signOut();
                  router.replace("/(auth)/login");
                }}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </CitizenShell>
  );
}
