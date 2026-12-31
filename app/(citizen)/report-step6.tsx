import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ProgressLine } from "../../src/components/common/Line";
import { Fact } from "../../src/components/common/ProfileParts";
import { Slab } from "../../src/components/common/Slab";
import { Heading, Text } from "../../src/components/common/Text";
import { ForensicBreakdown } from "../../src/components/report/ForensicBreakdown";
import { dateTime } from "../../src/constants/labels";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StatusBar } from "expo-status-bar";
import * as Location from "expo-location";
import { useReportDraft } from "../../src/report/ReportDraftContext";
import { ReportProgress } from "../../src/report/ReportProgress";
import { CRIME_LABELS } from "../../src/report/constants";
import { readTokens } from "../../src/auth/storage";
import { submitIncidentReport } from "../../src/report/api";
import { ReportScreenHeader } from "../../src/components/report/ReportScreenHeader";
import { useReportScreenLayout } from "../../src/report/reportScreenLayout";
import { ReportFooter } from "../../src/components/report/ReportFooter";
import { useAuth } from "../../src/auth/AuthContext";
import {
  computeAuthenticityScore,
  type AuthenticityAnalysis } from "../../src/report/authenticityEngine";
import { themed } from "../../src/theme/themed";
import { useTheme } from "../../src/theme/ThemeContext";

const ANALYSIS_STEPS = [
  "Photos and files",
  "Location",
  "Description",
  "Time",
  "Overall score",
];

const STEP_TIMINGS = [0, 700, 1400, 2100, 2800, 3600];

export default function ReportStep6() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const layout = useReportScreenLayout();
  const { draft, resetDraft } = useReportDraft();
  const { user } = useAuth();

  const [submitting, setSubmitting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0);
  const [analysis, setAnalysis] = useState<AuthenticityAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);

  const crimeLabel = draft.crimeSlug === "other" 
    ? draft.otherCrimeType 
    : draft.crimeSlug ? CRIME_LABELS[draft.crimeSlug] ?? draft.crimeSlug : "Not chosen";
  const when = dateTime(draft.incidentTimeIso);

  const onSubmit = async () => {
    setError(null);
    if (!draft.crimeSlug || !draft.description.trim()) {
      setError("Please complete all required steps.");
      return;
    }

    setAnalyzing(true);
    setAnalysisStep(0);

    // Start step animation — each step fires at the defined timing
    STEP_TIMINGS.slice(1, -1).forEach((ms, idx) => {
      setTimeout(() => setAnalysisStep(idx + 1), ms);
    });

    // Fetch live GPS in parallel with the animation
    let currentLat: number | null = null;
    let currentLon: number | null = null;
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === "granted") {
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced });
        currentLat = pos.coords.latitude;
        currentLon = pos.coords.longitude;
      }
    } catch {
      // Fail silently — GPS unavailable doesn't block submission
    }

    // Run the full scoring engine
    const result = await computeAuthenticityScore(draft, user, currentLat, currentLon);
    setAnalysis(result);

    // Wait for the last animation step, then show result
    setTimeout(() => {
      setAnalysisStep(ANALYSIS_STEPS.length); // triggers result screen
    }, STEP_TIMINGS[STEP_TIMINGS.length - 1]);
  };

  const finalizeSubmission = async () => {
    const tokens = await readTokens();
    if (!tokens?.accessToken) {
      setError("Please log in again.");
      setAnalyzing(false);
      return;
    }

    let fullDescription = draft.description.trim();
    if (draft.evidenceNote.trim()) {
      fullDescription += `\n\nEvidence note: ${draft.evidenceNote.trim()}`;
    }

    setSubmitting(true);
    try {
      const res = await submitIncidentReport(tokens.accessToken, {
        crimeSlug: draft.crimeSlug as string,
        otherCrimeType: draft.crimeSlug === "other" ? draft.otherCrimeType : undefined,
        description: fullDescription,
        locationText: draft.locationText.trim() || undefined,
        latitude: draft.latitude,
        longitude: draft.longitude,
        incidentTime: draft.incidentTimeIso,
        isHappeningNow: draft.isHappeningNow,
        isAnonymous: draft.isAnonymous,
        media:
          draft.media.length > 0
            ? draft.media.map((m) => ({
                fileUrl: m.url,
                fileName: m.fileName,
                mimeType: m.mimeType,
                fileSizeBytes: m.fileSizeBytes,
                mediaType: m.mediaType }))
            : undefined,
        authenticityAnalysis: analysis });
      resetDraft();
      router.replace({
        pathname: "/(citizen)/report-success",
        params: {
          displayCaseId: res.report.displayCaseId,
          status: res.report.status,
          newBadge: res.newBadge ? JSON.stringify(res.newBadge) : undefined } });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Could not submit report");
      setAnalyzing(false);
    } finally {
      setSubmitting(false);
    }
  };

  const showingResult = analysisStep >= ANALYSIS_STEPS.length && analysis !== null;

  if (analyzing) {
    return (
      <View style={{ flex: 1, backgroundColor: ui.bg }}>
        <StatusBar style="auto" />
        <ScrollView contentContainerStyle={[layout.scrollContentStyle, { paddingTop: insets.top + 40 }]}>
          {showingResult ? (
            <>
              <Heading size={36}>Ready to send</Heading>
              <Text style={styles.lead}>
                This score helps officers decide what to look at first. You can send your report whatever the score.
              </Text>
              <ForensicBreakdown analysis={analysis!} />
            </>
          ) : (
            <>
              <Heading size={36} style={{ marginBottom: 28 }}>Checking your report</Heading>
              <ProgressLine
                stages={ANALYSIS_STEPS.map((label, i) => ({ label, done: i <= analysisStep, current: i === analysisStep }))}
              />
            </>
          )}
        </ScrollView>
        {showingResult ? (
          <ReportFooter>
            <Slab label="Send report" trailing="arrow-forward" onPress={finalizeSubmission} busy={submitting} />
          </ReportFooter>
        ) : null}
      </View>
    );
  }

  const facts: [string, string][] = [
    ["What", crimeLabel],
    ["When", draft.isHappeningNow ? "Happening now" : when],
    ["Where", draft.locationText || "Pinned on the map"],
    ["Details", draft.description || "Not given"],
    ...(draft.evidenceNote ? ([["Evidence note", draft.evidenceNote]] as [string, string][]) : []),
    ["Files", draft.media.length ? String(draft.media.length) : "None"],
    ["Your name", draft.isAnonymous ? "Hidden" : "Shown"],
  ];

  return (
    <View style={{ flex: 1, backgroundColor: ui.bg }}>
      <StatusBar style="auto" />
      <ScrollView contentContainerStyle={layout.scrollContentStyle} showsVerticalScrollIndicator={false}>
        <ReportScreenHeader step={6} title="Check your report" />
        <ReportProgress currentStep={6} />
        {facts.map(([label, value]) => (
          <Fact key={label} label={label} value={value} />
        ))}
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>
      <ReportFooter>
        <Slab label="Check and send" trailing="arrow-forward" onPress={onSubmit} busy={submitting} />
      </ReportFooter>
    </View>
  );
}

const useStyles = themed((ui) => ({
  lead: { fontSize: 17, lineHeight: 26, color: ui.textSecondary, marginTop: 10, marginBottom: 20 },
  error: { fontSize: 16, lineHeight: 23, color: ui.danger, marginTop: 16 },
}));
