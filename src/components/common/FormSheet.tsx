import { useEffect, useRef, type ReactNode } from "react";
import { BackHandler, KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../theme/ThemeContext";

type Props = { visible: boolean; onClose: () => void; children: ReactNode };

/**
 * A pop-up with text boxes. Place it after the screen's shell, as the last thing on the screen.
 * It is not a Modal, because on Android a Modal is a separate window that KeyboardArea can't shrink.
 */
export function FormSheet({ visible, onClose, children }: Props) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    if (!visible) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      close.current();
      return true;
    });
    return () => back.remove();
  }, [visible]);

  if (!visible) return null;
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.scrim, { paddingTop: insets.top }]}
      accessibilityViewIsModal
    >
      <ScrollView
        style={{ flexGrow: 0, backgroundColor: colors.bg }}
        contentContainerStyle={{ padding: 24, paddingBottom: Math.max(insets.bottom + 24, 36) }}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFillObject, justifyContent: "flex-end", backgroundColor: "rgba(4,24,47,0.6)" },
});
