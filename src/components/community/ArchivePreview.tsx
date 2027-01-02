import { useEffect, useState } from "react";
import { TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import { fetchArchive, type ArchiveIncident } from "../../auth/api";
import { themed } from "../../theme/themed";
import { Text } from "../common/Text";
import { formatDate } from "./archive-helpers";
import { picturedSource, SourceThumb, sourceTag } from "./SourceImage";

const SHOWN = 5;

/** The newest past incidents that have a picture, for the Feed's main page. Shows nothing until there are some. */
export function ArchivePreview() {
  const styles = useStyles();
  const router = useRouter();
  const [items, setItems] = useState<ArchiveIncident[]>([]);

  useEffect(() => {
    fetchArchive(1)
      .then((r) => setItems(r.incidents.filter(picturedSource).slice(0, SHOWN)))
      .catch(() => setItems([])); // the Past incidents row below still leads to the full list
  }, []);

  if (!items.length) return null;
  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Past incidents</Text>
      {items.map((i) => {
        const source = picturedSource(i)!;
        return (
          <TouchableOpacity
            key={i.id}
            style={styles.row}
            activeOpacity={0.8}
            accessibilityRole="button"
            onPress={() => router.push(`/(citizen)/archive-report/${i.id}`)}
          >
            <SourceThumb source={source} />
            <View style={styles.text}>
              <Text style={styles.title} numberOfLines={2}>{i.title}</Text>
              <Text style={styles.meta}>{formatDate(i)}, {i.state}</Text>
              <Text style={styles.meta}>{sourceTag(source)}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const useStyles = themed((ui) => ({
  section: { marginTop: 24 },
  heading: { fontSize: 26, lineHeight: 32, fontWeight: "700", color: ui.text, marginBottom: 8 },
  row: { flexDirection: "row", gap: 14, paddingVertical: 14, borderTopWidth: 1, borderTopColor: ui.border },
  text: { flex: 1, gap: 2 },
  title: { fontSize: 18, lineHeight: 24, fontWeight: "700", color: ui.text },
  meta: { fontSize: 15, lineHeight: 21, color: ui.textSecondary },
}));
