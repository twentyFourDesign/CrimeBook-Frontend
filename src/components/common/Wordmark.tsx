import { Image } from "react-native";

type Props = { width: number; color: string };

/** The "crime book" lettering on its own. */
export function Wordmark({ width, color }: Props) {
  return (
    <Image
      source={require("../../../assets/brand/wordmark.png")}
      style={{ width, height: (width * 174) / 406, tintColor: color }}
      accessibilityLabel="CrimeBook"
      resizeMode="contain"
    />
  );
}

/** Crest and lettering together. */
export function LogoLockup({ width, color }: Props) {
  return (
    <Image
      source={require("../../../assets/brand/lockup.png")}
      style={{ width, height: (width * 411) / 412, tintColor: color }}
      accessibilityLabel="CrimeBook"
      resizeMode="contain"
    />
  );
}
