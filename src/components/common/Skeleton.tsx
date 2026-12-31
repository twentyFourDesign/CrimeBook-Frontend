import React, { useEffect, useRef } from "react";
import { Animated, View, ViewStyle } from "react-native";
import { themed } from "../../theme/themed";
import { useTheme } from "../../theme/ThemeContext";

interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  style?: ViewStyle;
  circle?: boolean;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width,
  height,
  borderRadius = 0,
  style,
  circle,
}) => {
  const { colors: ui } = useTheme();
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );

    animation.start();

    return () => animation.stop();
  }, [opacity]);

  const skeletonStyle: ViewStyle = {
    //@ts-ignore
    width: width || "100%",
    //@ts-ignore
    height: height || 20,
    borderRadius: circle ? (typeof height === "number" ? height / 2 : 999) : borderRadius,
    backgroundColor: ui.surfaceFaint,
  };

  return <Animated.View style={[skeletonStyle, { opacity }, style]} />;
};

export const SkeletonRow: React.FC<{ children: React.ReactNode; style?: ViewStyle }> = ({
  children,
  style,
}) => {
  const styles = useStyles();
  return <View style={[styles.row, style]}>{children}</View>;
};

const useStyles = themed((ui) => ({
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
}));
