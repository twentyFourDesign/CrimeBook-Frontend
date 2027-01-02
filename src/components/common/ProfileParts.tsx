import React from "react";
import { Image, Pressable, Switch, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CrimeBookLoader } from "./CrimeBookLoader";
import { Heading, Text } from "./Text";
import { useTheme } from "../../theme/ThemeContext";
import { themed } from "../../theme/themed";

type HeadProps = {
  name: string;
  avatarUrl?: string | null;
  uploading?: boolean;
  onChangePhoto: () => void;
  /** Short facts under the name, one per line */
  lines: string[];
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase() || "?";
}

/** Keeps the phone's status bar on navy while the page scrolls under it. */
export function StatusStrip() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return <View style={{ height: insets.top, backgroundColor: colors.fill }} />;
}

/** The navy block at the top of the citizen and officer profiles. */
export function ProfileHead({ name, avatarUrl, uploading, onChangePhoto, lines }: HeadProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.head}>
      <Pressable onPress={onChangePhoto} disabled={uploading} accessibilityRole="button" accessibilityLabel="Change photo">
        <View style={styles.photo}>
          {uploading ? (
            <CrimeBookLoader size="small" barColor={colors.onFill} ballColor={colors.onFillSoft} />
          ) : avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.image} />
          ) : (
            <Heading size={40} style={{ color: colors.onFill }}>{initials(name)}</Heading>
          )}
        </View>
        <Text style={styles.change}>Change</Text>
      </Pressable>
      <View style={{ flex: 1 }}>
        <Heading size={32} style={{ color: colors.onFill, marginBottom: 6 }}>{name}</Heading>
        {lines.map((l) => (
          <Text key={l} style={styles.line}>{l}</Text>
        ))}
      </View>
    </View>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <Heading size={26} style={{ marginBottom: 14 }}>{title}</Heading>
      {children}
    </View>
  );
}

type SettingProps = { label: string; detail?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean };

export function Setting({ label, detail, value, onChange, disabled }: SettingProps) {
  const styles = useStyles();
  return (
    <View style={styles.setting}>
      <View style={{ flex: 1 }}>
        <Text style={styles.settingLabel}>{label}</Text>
        {detail ? <Text style={styles.settingDetail}>{detail}</Text> : null}
      </View>
      <BrandSwitch label={label} value={value} onChange={onChange} disabled={disabled} />
    </View>
  );
}

export function BrandSwitch({ label, value, onChange, disabled }: Omit<SettingProps, "detail">) {
  const { colors } = useTheme();
  return (
    <Switch
      value={value}
      onValueChange={onChange}
      disabled={disabled}
      accessibilityLabel={label}
      trackColor={{ false: colors.borderStrong, true: colors.line }}
      thumbColor="#FFFFFF"
      ios_backgroundColor={colors.borderStrong}
      {...({ activeThumbColor: "#FFFFFF" } as object)}
    />
  );
}

/** One fact: what it is on the left, the answer on the right. */
export function Fact({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  );
}

export function DarkModeSetting() {
  const { isDark, toggle } = useTheme();
  return <Setting label="Dark mode" value={isDark} onChange={toggle} />;
}

const useStyles = themed((ui) => ({
  head: { flexDirection: "row", gap: 18, backgroundColor: ui.fill, paddingHorizontal: 20, paddingVertical: 24 },
  photo: { width: 92, height: 92, backgroundColor: ui.fillAlt, alignItems: "center", justifyContent: "center" },
  image: { width: 92, height: 92 },
  change: { fontSize: 15, fontWeight: "700", color: ui.onFill, paddingVertical: 10 },
  line: { fontSize: 16, lineHeight: 24, color: ui.onFill },
  section: { paddingTop: 28 },
  setting: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 64, paddingVertical: 10, borderTopWidth: 1, borderTopColor: ui.border },
  settingLabel: { fontSize: 17, lineHeight: 24, fontWeight: "600" },
  fact: { flexDirection: "row", gap: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: ui.border },
  factLabel: { flex: 2, fontSize: 16, lineHeight: 23, color: ui.textSecondary },
  factValue: { flex: 3, fontSize: 16, lineHeight: 23, fontWeight: "600" },
  settingDetail: { fontSize: 15, lineHeight: 21, color: ui.textSecondary },
}));
