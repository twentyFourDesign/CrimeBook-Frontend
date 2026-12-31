import { View, ScrollView } from "react-native";
import { Text } from "../../src/components/common/Text";
import { StatusBar } from "expo-status-bar";
import { ScreenBackButton } from "../../src/components/common/ScreenBackButton";
import { Icon } from "../../src/components/common/Icon";
import { themed } from "../../src/theme/themed";
import { useTheme } from "../../src/theme/ThemeContext";

export default function IncidentReview() {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  return (
    <View style={styles.wrapper}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <ScreenBackButton />
          <View>
            <Text style={styles.heading}>Incident Review</Text>
            <Text style={styles.reportNo}>Report # 1</Text>
          </View>
          <View style={styles.pendingBadge}>
            <Text style={styles.pendingText}>Pending</Text>
          </View>
        </View>

        {/* Incident Title Card */}
        <View style={styles.titleCard}>
          <View style={styles.incidentIconBox}>
            <Icon name="lock-closed" size={22} color={ui.danger} />
          </View>
          <View>
            <Text style={styles.incidentTitle}>Armed Robbery</Text>
            <Text style={styles.incidentMeta}>March 16, 2026  •  2:42 PM</Text>
          </View>
        </View>

        {/* Location */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name="location" size={16} color={ui.accent} />
            <Text style={styles.sectionTitle}>Location</Text>
          </View>
          {/* Map Placeholder */}
          <View style={styles.mapPlaceholder}>
            <Icon name="map-outline" size={48} color={ui.accent} />
          </View>
          <View style={styles.locationRow}>
            <Text style={styles.locationText}><Icon name="location-outline" size={12} /> Main St & 5th Ave</Text>
            <Text style={styles.timeText}><Icon name="time-outline" size={12} /> 8 min ago</Text>
          </View>
        </View>

        {/* Description */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name="document-text" size={16} color={ui.accent} />
            <Text style={styles.sectionTitle}>Description</Text>
          </View>
          <Text style={styles.descText}>
            Two Aspects were fleeing the scene after robbing a convenience store ar gunpoint. One suspect was wearing a dark hoodie. The other had a red cap. No injuries reported. Police Units have been dispatched to the area.
          </Text>
        </View>

        {/* Evidence */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name="camera" size={16} color={ui.accent} />
            <Text style={styles.sectionTitle}>Evidence</Text>
          </View>
          <View style={styles.evidenceRow}>
            <View style={styles.evidenceBox}><Icon name="camera-outline" size={28} color={ui.accent} /></View>
            <View style={styles.evidenceBox}><Icon name="camera-outline" size={28} color={ui.accent} /></View>
          </View>
        </View>

        {/* Anonymous Reporter */}
        <View style={styles.reporterRow}>
          <View style={styles.reporterLeft}>
            <Icon name="person" size={18} color={ui.textSecondary} />
            <Text style={styles.reporterText}>Anonymous Reporter</Text>
          </View>
          <Text style={styles.reporterConfidence}>● 72%</Text>
        </View>

      </ScrollView>
    </View>
  );
}

const useStyles = themed((ui) => ({
  wrapper: { flex: 1, backgroundColor: ui.surfaceFaint },
  container: { paddingHorizontal: 20, paddingTop: 52, paddingBottom: 32 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  heading: { fontSize: 18, fontWeight: '700', color: ui.text, flex: 1 },
  reportNo: { fontSize: 14, color: ui.textSecondary },
  pendingBadge: { backgroundColor: ui.warningBg, paddingHorizontal: 10, paddingVertical: 4, },
  pendingText: { fontSize: 13, fontWeight: '700', color: ui.warning },
  titleCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: ui.surface, padding: 16, marginBottom: 16, },
  incidentIconBox: { width: 44, height: 44, backgroundColor: ui.dangerBg, justifyContent: 'center', alignItems: 'center' },
  incidentTitle: { fontSize: 16, fontWeight: '700', color: ui.text },
  incidentMeta: { fontSize: 14, color: ui.textSecondary, marginTop: 2 },
  section: { backgroundColor: ui.surface, padding: 16, marginBottom: 14, },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: ui.text },
  mapPlaceholder: { height: 140, backgroundColor: ui.surfaceFaint, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  locationRow: { flexDirection: 'row', justifyContent: 'space-between' },
  locationText: { fontSize: 14, color: ui.textSecondary },
  timeText: { fontSize: 14, color: ui.textSecondary },
  descText: { fontSize: 15, color: ui.text, lineHeight: 22 },
  evidenceRow: { flexDirection: 'row', gap: 12 },
  evidenceBox: { width: 80, height: 80, backgroundColor: ui.surfaceFaint, justifyContent: 'center', alignItems: 'center' },
  reporterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: ui.surface, padding: 16, },
  reporterLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  reporterText: { fontSize: 15, fontWeight: '600', color: ui.text },
  reporterConfidence: { fontSize: 15, color: ui.success, fontWeight: '600' },
}));