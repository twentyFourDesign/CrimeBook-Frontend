// CrimeBook colours. Everything comes from the logo's navy, blue and teal, plus one red kept for SOS and danger.
import { BRAND } from "../constants/branding";

export type ColorPalette = {
  /** Page */
  bg: string;
  /** Inputs, sheets and anything that sits on the page */
  surface: string;
  /** Quiet blocks: tab bar, notes, selected rows */
  surfaceFaint: string;
  border: string;
  borderStrong: string;

  text: string;
  textSecondary: string;
  textTertiary: string;

  /** Links, icons and small highlights */
  accent: string;
  accentSoft: string;
  /** Solid blocks and main buttons. Text on them is always onFill. */
  fill: string;
  fillAlt: string;
  fillDisabled: string;
  onFill: string;
  onFillSoft: string;
  /** The progress line, map markers and step dots */
  line: string;
  onLine: string;

  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  danger: string;
  dangerBg: string;
  /** SOS and other emergencies, the same in light and dark */
  sos: string;
};

export const LIGHT: ColorPalette = {
  bg: "#FFFFFF",
  surface: "#FFFFFF",
  surfaceFaint: "#E9F2F8",
  border: "#C9D8E6",
  borderStrong: "#8AA5BD",

  text: BRAND.navy,
  textSecondary: "#3B5878",
  textTertiary: "#506C88",

  accent: BRAND.blue,
  accentSoft: "#CFE6F1",
  fill: BRAND.navy,
  fillAlt: BRAND.blue,
  fillDisabled: "#567593",
  onFill: "#FFFFFF",
  onFillSoft: "#CFE6F1",
  line: BRAND.blue,
  onLine: "#FFFFFF",

  success: "#17633D",
  successBg: "#D8EEE2",
  warning: "#7A4A00",
  warningBg: "#FBE8C4",
  danger: "#B0121E",
  dangerBg: "#FBE0E1",
  sos: "#BE1622",
};

export const DARK: ColorPalette = {
  bg: "#04182F",
  surface: "#0A2747",
  surfaceFaint: "#0A2A4C",
  border: "#234567",
  borderStrong: "#4B7197",

  text: "#FFFFFF",
  textSecondary: "#B4CADF",
  textTertiary: "#9DB6CE",

  accent: "#6CC3E6",
  accentSoft: "#123F66",
  fill: "#0B5CA5",
  fillAlt: BRAND.blue,
  fillDisabled: "#2C4F72",
  onFill: "#FFFFFF",
  onFillSoft: "#CFE6F1",
  line: BRAND.teal,
  onLine: "#04182F",

  success: "#7FDBAA",
  successBg: "#0F3B2A",
  warning: "#F7C566",
  warningBg: "#40300E",
  danger: "#FF9A9A",
  dangerBg: "#4A141C",
  sos: "#BE1622",
};
