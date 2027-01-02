import { useState } from "react";
import { Image, Linking, TouchableOpacity, View } from "react-native";
import type { ArchiveIncident, ArchiveSource } from "../../auth/api";
import { themed } from "../../theme/themed";
import { Text } from "../common/Text";

export const sourceTag = (s: ArchiveSource) =>
  [
    s.image?.illustrative ? "Illustration only" : null,
    `Source: ${s.publisher}`,
    s.image?.credit ? `Photo: ${s.image.credit}` : null,
  ]
    .filter(Boolean)
    .join(". ");

/** The first source of a record that has a picture. */
export const picturedSource = (i: ArchiveIncident) => i.sources.find((s) => s.image);

/** Stands in where a report has no picture. Says nothing itself, so screen readers skip it. */
export const PLACEHOLDER = require("../../../assets/images/report-placeholder.jpg");
export const PLACEHOLDER_SMALL = require("../../../assets/images/report-placeholder-small.jpg");

export function ReportPlaceholder() {
  const styles = useStyles();
  // Sized by the box: a bundled picture brings its own height, which would win over aspectRatio.
  return (
    <View style={styles.image}>
      <Image source={PLACEHOLDER} style={styles.fillBox} resizeMode="cover" accessible={false} />
    </View>
  );
}

/** The picture a source article shows, tagged with its publisher. Tapping it opens the article. */
export function SourceImage({ source }: { source: ArchiveSource }) {
  const styles = useStyles();
  const [failed, setFailed] = useState(false);
  const { image } = source;
  // Publishers move and remove pictures.
  if (!image || failed) return <ReportPlaceholder />;
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      accessibilityRole="link"
      accessibilityLabel={`${image.alt ?? "Picture from the source article"}. ${sourceTag(source)}. Opens the article.`}
      onPress={() => Linking.openURL(source.url).catch(() => null)}
    >
      <Image source={{ uri: image.url }} style={styles.image} resizeMode="cover" onError={() => setFailed(true)} />
      <Text style={styles.tag}>{sourceTag(source)}</Text>
    </TouchableOpacity>
  );
}

/** Small version for lists. The list item itself says who the source is. */
export function SourceThumb({ source }: { source?: ArchiveSource }) {
  const styles = useStyles();
  const [failed, setFailed] = useState(false);
  return (
    <Image
      source={source?.image && !failed ? { uri: source.image.url } : PLACEHOLDER_SMALL}
      style={styles.thumb}
      resizeMode="cover"
      accessible={false}
      onError={() => setFailed(true)}
    />
  );
}

const useStyles = themed((ui) => ({
  image: { width: "100%", aspectRatio: 16 / 9, backgroundColor: ui.border },
  fillBox: { width: "100%", height: "100%" },
  tag: { fontSize: 15, lineHeight: 21, color: ui.textSecondary, marginTop: 6 },
  thumb: { flexShrink: 0, width: 104, height: 78, backgroundColor: ui.border },
}));
