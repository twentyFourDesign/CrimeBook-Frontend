import { Linking } from "react-native";

/** Opens Google Maps at a point. */
export function openMap(latitude: number, longitude: number) {
  Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`).catch(() => null);
}
