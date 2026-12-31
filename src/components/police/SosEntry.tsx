import { Linking, Pressable, View } from "react-native";
import { AudioClip } from "./AudioClip";
import { openMap } from "./openMap";
import { Icon } from "../common/Icon";
import { Fact } from "../common/ProfileParts";
import { Slab } from "../common/Slab";
import { Heading, Text } from "../common/Text";
import { timeAgo } from "../../constants/geo";
import { useTheme } from "../../theme/ThemeContext";
import { themed } from "../../theme/themed";
import type { PoliceSosActiveItem } from "../../auth/types";

type Props = { alert: PoliceSosActiveItem; onResolve?: () => void; resolving?: boolean };

/** Everything an officer needs about one person asking for help. Red means the duress code was used. */
export function SosEntry({ alert: a, onResolve, resolving }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const at = a.latestLocation ?? a;
  const u = a.user;
  const hasHomePin = u.homeLatitude != null && u.homeLongitude != null;

  return (
    <View style={styles.wrap}>
      <View style={[styles.head, { backgroundColor: a.isDuressActive ? colors.sos : colors.fill }]}>
        <Text style={styles.kind}>
          {a.isDuressActive ? "Duress code used" : a.isSilent ? "Silent SOS" : "SOS"}, {timeAgo(a.duressActivatedAt ?? a.createdAt)}
        </Text>
        <Heading size={36} style={{ color: colors.onFill }}>{u.name}</Heading>
        {a.isDuressActive ? <Text style={styles.warn}>They may be forced to say they are safe.</Text> : null}
        {u.phone ? (
          <Pressable onPress={() => Linking.openURL(`tel:${u.phone}`)} style={styles.call} accessibilityRole="button" accessibilityLabel={`Call ${u.name}`}>
            <Icon name="call" size={24} color={colors.onFill} />
            <Text style={styles.callText}>{u.phone}</Text>
          </Pressable>
        ) : (
          <Text style={styles.warn}>No phone number</Text>
        )}
      </View>

      <View style={{ flexDirection: "row", gap: 4, marginTop: 4 }}>
        <Slab label="Go to them" icon="navigate" onPress={() => openMap(at.latitude, at.longitude)} style={{ flex: 1 }} />
        {onResolve ? <Slab label="Resolved" icon="checkmark" tone="quiet" onPress={onResolve} busy={resolving} style={{ flex: 1 }} /> : null}
      </View>

      <View style={styles.body}>
        <Fact label="Started" value={timeAgo(a.createdAt)} />
        {a.latestLocation?.loggedAt ? <Fact label="Location updated" value={timeAgo(a.latestLocation.loggedAt)} /> : null}
        <Fact label="Contacts told" value={String(a.notifiedCount)} />
        {u.homeAddress ? <Fact label="Home" value={u.homeAddress} /> : null}
        {u.occupation ? <Fact label="Work" value={u.occupation} /> : null}
        {u.email ? <Fact label="Email" value={u.email} /> : null}
        {hasHomePin ? (
          <Slab label="Show home on the map" icon="home" tone="quiet" onPress={() => openMap(u.homeLatitude!, u.homeLongitude!)} style={{ marginBottom: 12 }} />
        ) : null}
        {a.liveMediaLinks.length ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 4 }}>
            {a.liveMediaLinks.map((url, i) => (
              <AudioClip key={url} url={url} label={`Clip ${i + 1}`} />
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const useStyles = themed((ui) => ({
  wrap: { marginHorizontal: -20, marginBottom: 32 },
  head: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 10 },
  kind: { fontSize: 17, fontWeight: "700", color: ui.onFill, marginBottom: 4 },
  warn: { fontSize: 17, lineHeight: 25, color: ui.onFill, marginTop: 4, marginBottom: 8 },
  call: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52 },
  callText: { fontSize: 22, fontWeight: "700", color: ui.onFill },
  body: { paddingHorizontal: 20, paddingTop: 12 },
}));
