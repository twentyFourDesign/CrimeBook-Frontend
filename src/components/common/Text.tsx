import React, { createContext, forwardRef, useContext } from "react";
import {
  StyleSheet,
  Text as RNText,
  TextInput as RNTextInput,
  type TextInputProps,
  type TextProps,
  type TextStyle,
} from "react-native";
import { bodyFont } from "../../theme/fonts";
import { useTheme } from "../../theme/ThemeContext";

/** Set by the root layout once Inter has loaded. Stays false on iPhones, which use San Francisco. */
export const FontsReady = createContext(false);
const InsideText = createContext(false);

function withFont(style: TextProps["style"], ready: boolean, inherits: boolean): TextStyle | undefined {
  const flat = StyleSheet.flatten(style) as TextStyle | undefined;
  if (!ready) return flat?.fontFamily ? { ...flat, fontFamily: undefined } : flat;
  if (flat?.fontFamily) return flat;
  if (inherits && flat?.fontWeight == null) return flat;
  return { ...flat, fontFamily: bodyFont(flat?.fontWeight), fontWeight: undefined };
}

/** Use this instead of React Native's Text, so words are set in the app's font and theme colour. */
export const Text = forwardRef<RNText, TextProps>(function Text({ style, ...props }, ref) {
  const ready = useContext(FontsReady);
  const nested = useContext(InsideText);
  const { colors } = useTheme();
  return (
    <InsideText.Provider value>
      <RNText ref={ref} {...props} style={[!nested && { color: colors.text }, withFont(style, ready, nested)]} />
    </InsideText.Provider>
  );
});

/** Screen titles and section titles. */
export const Heading = forwardRef<RNText, TextProps & { size?: number }>(function Heading(
  { style, size = 26, ...props },
  ref,
) {
  return (
    <Text
      ref={ref}
      accessibilityRole="header"
      {...props}
      style={[{ fontWeight: "700", fontSize: size, lineHeight: Math.round(size * 1.2) }, style]}
    />
  );
});

export const TextInput = forwardRef<RNTextInput, TextInputProps>(function TextInput({ style, ...props }, ref) {
  const ready = useContext(FontsReady);
  const { colors } = useTheme();
  return (
    <RNTextInput
      ref={ref}
      placeholderTextColor={colors.textTertiary}
      {...props}
      style={[{ color: colors.text }, withFont(style, ready, false)]}
    />
  );
});
export type TextInput = RNTextInput;
