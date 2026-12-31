import React from "react";
import type { StyleProp, TextStyle } from "react-native";
import { createIconSet } from "@expo/vector-icons";
import glyphs from "./icon-glyphs.json";

/**
 * CrimeBook icon family, drawn from the logo crest. Sources and build script: scripts/icons.
 * "name" is the solid version, "name-outline" the line version.
 */
export type IconName = keyof typeof glyphs;

const IconFont = createIconSet(
  glyphs,
  "CrimeBookIcons",
  require("../../../assets/fonts/CrimeBookIcons.ttf"),
);

type Props = {
  name: IconName;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
};

export function Icon({ name, size = 24, color, style }: Props) {
  // Badge and goal icon names come from the API, so an unknown one must not crash the screen.
  const known: IconName = name in glyphs ? name : "ribbon-outline";
  return <IconFont name={known} size={size} color={color} style={style} />;
}
