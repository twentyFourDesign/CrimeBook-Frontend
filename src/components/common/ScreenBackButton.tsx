import { Pressable, StyleSheet } from "react-native";
import { useRouter, type Href } from "expo-router";
import { Icon } from "./Icon";
import { useTheme } from "../../theme/ThemeContext";

type Props = {
  /** When `router.canGoBack()` is false (e.g. after `replace`), navigate here instead of calling `back()`. */
  fallbackHref?: Href;
  /** For use on top of a map */
  solid?: boolean;
};

/** Shared back control — use with Stack so iOS edge swipe + this stay aligned. */
export function ScreenBackButton({ fallbackHref, solid }: Props) {
  const router = useRouter();
  const { colors } = useTheme();
  const onPress = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    if (fallbackHref != null) {
      router.replace(fallbackHref);
    }
  };
  return (
    <Pressable
      onPress={onPress}
      style={[styles.btn, solid && { backgroundColor: colors.bg, marginLeft: 0 }]}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel="Go back"
    >
      <Icon name="arrow-back" size={24} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { width: 44, height: 44, marginLeft: -10, justifyContent: "center", alignItems: "center" },
});
