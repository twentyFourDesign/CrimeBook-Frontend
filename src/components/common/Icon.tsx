import React from "react";
import type { StyleProp, TextStyle } from "react-native";
import { createIconSet } from "@expo/vector-icons";
import { BRAND } from "../../constants/branding";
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

/** The interface blues, shown in the logo's blue on icons. */
const TO_BRAND: Record<string, string> = {
  "#2563EB": BRAND.blue,
  "#1D4ED8": BRAND.blue,
  "#276EF1": BRAND.teal,
  "#58A6FF": BRAND.teal,
};

/** These sit inside text links and buttons, so they keep the colour of the text beside them. */
const FOLLOWS_TEXT = /^(arrow|chevron)-/;

type Props = {
  name: IconName;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
};

export function Icon({ name, size = 24, color, style }: Props) {
  // Badge and goal icon names come from the API, so an unknown one must not crash the screen.
  const known: IconName = name in glyphs ? name : "ribbon-outline";
  const tint = color && !FOLLOWS_TEXT.test(known) ? TO_BRAND[color.toUpperCase()] ?? color : color;
  return <IconFont name={known} size={size} color={tint} style={style} />;
}
