import React, { useEffect, useRef, useState } from "react";
import { Animated, Modal, TouchableOpacity, Vibration, View } from "react-native";
import { Text } from "../common/Text";
import { Icon } from "../common/Icon";
import { themed } from "../../theme/themed";
import { useTheme } from "../../theme/ThemeContext";
import { HEADING_FONT } from "../../theme/fonts";

interface PinKeypadProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  onSubmit: (pin: string) => void;
  onCancel?: () => void;
  loading?: boolean;
  errorMessage?: string | null;
  pinLength?: number; // default 4
  resetKey?: string;
}

const KEYS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["", "0", "⌫"],
];

export function PinKeypad({
  visible,
  title,
  subtitle,
  onSubmit,
  onCancel,
  loading = false,
  errorMessage,
  pinLength = 4,
  resetKey,
}: PinKeypadProps) {
  const styles = useStyles();
  const { colors: ui } = useTheme();
  const [digits, setDigits] = useState<string[]>([]);
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const dotAnims = useRef(
    Array.from({ length: pinLength }, () => new Animated.Value(0))
  ).current;

  // Reset digits and dot animations whenever a new keypad stage starts.
  useEffect(() => {
    if (visible) {
      setDigits([]);
      dotAnims.forEach((anim) => anim.setValue(0));
    }
  }, [visible, resetKey, dotAnims]);

  // Shake + vibrate on error
  useEffect(() => {
    if (errorMessage) {
      Vibration.vibrate([0, 80, 60, 80]);
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 12, duration: 60, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -12, duration: 60, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 8, duration: 60, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
      ]).start();
      setDigits([]);
    }
  }, [errorMessage]);

  // Dot fill animation
  const animateDot = (index: number, fill: boolean) => {
    Animated.spring(dotAnims[index], {
      toValue: fill ? 1 : 0,
      tension: 200,
      friction: 8,
      useNativeDriver: true,
    }).start();
  };

  const handleKey = (key: string) => {
    if (loading) return;

    if (key === "⌫") {
      if (digits.length > 0) {
        animateDot(digits.length - 1, false);
        setDigits((d) => d.slice(0, -1));
      }
      return;
    }

    if (key === "" || digits.length >= pinLength) return;

    const next = [...digits, key];
    animateDot(next.length - 1, true);
    setDigits(next);

    if (next.length === pinLength) {
      // Small delay so user sees last dot fill
      setTimeout(() => onSubmit(next.join("")), 150);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerTextBlock}>
              <Text style={styles.title}>{title}</Text>
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
            {onCancel ? (
              <TouchableOpacity style={styles.cancelBtn} onPress={onCancel} disabled={loading}>
                <Icon name="close" size={26} color={ui.text} />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Dots */}
          <Animated.View style={[styles.dots, { transform: [{ translateX: shakeAnim }] }]}>
            {Array.from({ length: pinLength }).map((_, i) => {
              const scale = dotAnims[i].interpolate({
                inputRange: [0, 1],
                outputRange: [1, 1.25],
              });
              const filled = i < digits.length;
              return (
                <Animated.View
                  key={i}
                  style={[
                    styles.dot,
                    filled ? styles.dotFilled : styles.dotEmpty,
                    { transform: [{ scale }] },
                  ]}
                />
              );
            })}
          </Animated.View>

          {errorMessage ? (
            <Text style={styles.error}>{errorMessage}</Text>
          ) : (
            <Text style={styles.errorPlaceholder}> </Text>
          )}

          {/* Keypad */}
          <View style={styles.keypad}>
            {KEYS.map((row, ri) => (
              <View key={ri} style={styles.keyRow}>
                {row.map((key, ki) => (
                  <TouchableOpacity
                    key={ki}
                    style={[
                      styles.key,
                      key === "" && styles.keyInvisible,
                      key === "⌫" && styles.keyBackspace,
                    ]}
                    onPress={() => handleKey(key)}
                    disabled={loading || key === ""}
                    activeOpacity={0.6}
                  >
                    {key === "⌫" ? (
                      <Icon name="backspace-outline" size={30} color={ui.text} />
                    ) : (
                      <Text style={styles.keyText}>{key}</Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            ))}
          </View>

          {loading && (
            <Text style={styles.verifying}>Checking…</Text>
          )}
        </View>
      </View>
    </Modal>
  );
}

const useStyles = themed((ui) => ({
  overlay: { flex: 1, backgroundColor: "rgba(4,24,47,0.6)", justifyContent: "flex-end" },
  sheet: { backgroundColor: ui.bg, paddingTop: 28, paddingBottom: 28, alignItems: "center" },
  headerRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", width: "100%", paddingHorizontal: 24, marginBottom: 24 },
  headerTextBlock: { flex: 1 },
  title: { fontSize: 30, lineHeight: 36, fontFamily: HEADING_FONT, color: ui.text },
  subtitle: { fontSize: 17, lineHeight: 25, color: ui.textSecondary, marginTop: 6 },
  cancelBtn: { width: 44, height: 44, justifyContent: "center", alignItems: "center", marginRight: -10 },
  dots: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 8,
  },
  dot: { width: 22, height: 22, borderRadius: 11 },
  dotEmpty: { borderWidth: 4, borderColor: ui.borderStrong, backgroundColor: ui.bg },
  dotFilled: { backgroundColor: ui.line },
  error: { color: ui.danger, fontSize: 16, lineHeight: 23, fontWeight: "600", marginVertical: 12, paddingHorizontal: 24, textAlign: "center" },
  errorPlaceholder: { fontSize: 16, lineHeight: 23, marginVertical: 12 },
  keypad: { width: "100%", gap: 4 },
  keyRow: { flexDirection: "row", gap: 4 },
  key: { flex: 1, height: 72, backgroundColor: ui.surfaceFaint, justifyContent: "center", alignItems: "center" },
  keyInvisible: { backgroundColor: "transparent" },
  keyBackspace: { backgroundColor: ui.surfaceFaint },
  keyText: { fontSize: 32, fontWeight: "600", color: ui.text },
  verifying: {
    marginTop: 16,
    color: ui.textSecondary,
    fontSize: 15,
    fontWeight: "600",
  },
}));
