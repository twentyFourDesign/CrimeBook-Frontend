import { useEffect, useRef, useState } from "react";
import { Alert, Pressable } from "react-native";
import { Audio } from "expo-av";
import { Icon } from "../common/Icon";
import { Text } from "../common/Text";
import { useTheme } from "../../theme/ThemeContext";

/** Plays one SOS or evidence recording. */
export function AudioClip({ url, label }: { url: string; label: string }) {
  const { colors } = useTheme();
  const [playing, setPlaying] = useState(false);
  const sound = useRef<Audio.Sound | null>(null);

  useEffect(() => () => void sound.current?.unloadAsync().catch(() => null), []);

  const stop = async () => {
    const s = sound.current;
    sound.current = null;
    setPlaying(false);
    await s?.unloadAsync().catch(() => null);
  };

  const toggle = async () => {
    if (playing) return stop();
    try {
      const { sound: s } = await Audio.Sound.createAsync({ uri: url }, { shouldPlay: true });
      sound.current = s;
      setPlaying(true);
      s.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) stop();
      });
    } catch {
      Alert.alert("Could not play this clip", "Check your connection and try again.");
    }
  };

  return (
    <Pressable
      onPress={toggle}
      accessibilityRole="button"
      accessibilityLabel={`${playing ? "Stop" : "Play"} ${label}`}
      style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, paddingHorizontal: 14, backgroundColor: colors.surfaceFaint }}
    >
      <Icon name={playing ? "stop-circle" : "play-circle"} size={26} color={colors.accent} />
      <Text style={{ fontSize: 16, fontWeight: "700" }}>{label}</Text>
    </Pressable>
  );
}
