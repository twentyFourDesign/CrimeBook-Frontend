import React from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Heading } from "./Text";
import { StatusStrip } from "./ProfileParts";
import { LogoLockup } from "./Wordmark";
import { useTheme } from "../../theme/ThemeContext";
import { themed } from "../../theme/themed";

/** Logo block, title and form, shared by log in, sign up and the code screen. */
export function AuthFrame({ title, children }: { title: string; children: React.ReactNode }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <StatusBar style="light" />
      <StatusStrip />
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + 24 }} keyboardShouldPersistTaps="handled">
        <View style={styles.brand}>
          <LogoLockup width={124} color={colors.onFill} />
        </View>
        <View style={styles.form}>
          <Heading size={34} style={styles.title}>{title}</Heading>
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = themed((ui) => ({
  screen: { flex: 1, backgroundColor: ui.bg },
  brand: { backgroundColor: ui.fill, paddingHorizontal: 24, paddingVertical: 28 },
  form: { paddingHorizontal: 24, paddingTop: 28 },
  title: { marginBottom: 18 },
}));
