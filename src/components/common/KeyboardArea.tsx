import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Keyboard, Platform, View } from "react-native";
import { SafeAreaInsetsContext, useSafeAreaInsets } from "react-native-safe-area-context";

const KeyboardOpen = createContext(false);

/** True while the on-screen keyboard is open on Android. */
export const useKeyboardOpen = () => useContext(KeyboardOpen);

/**
 * Ends the app above the Android keyboard. The app draws edge to edge, so Android no longer
 * shrinks it. Once it shrinks, each ScrollView brings its focused field into view by itself.
 * iPhone screens use KeyboardAvoidingView instead.
 */
export function KeyboardArea({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    const shown = Keyboard.addListener("keyboardDidShow", (e) => setHeight(e.endCoordinates.height));
    const hidden = Keyboard.addListener("keyboardDidHide", () => setHeight(0));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  const open = height > 0;
  // The keyboard already covers the navigation bar, so screens must not leave room for it again.
  const inner = useMemo(() => (open ? { ...insets, bottom: 0 } : insets), [open, insets]);

  return (
    // Android reports the keyboard's height without the navigation bar under it.
    <View style={{ flex: 1, paddingBottom: open ? height + insets.bottom : 0 }}>
      <SafeAreaInsetsContext.Provider value={inner}>
        <KeyboardOpen.Provider value={open}>{children}</KeyboardOpen.Provider>
      </SafeAreaInsetsContext.Provider>
    </View>
  );
}
