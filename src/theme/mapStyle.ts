import type { MapStyleElement } from "react-native-maps";

const style = (land: string, road: string, minor: string, water: string, label: string, halo: string): MapStyleElement[] => [
  { elementType: "geometry", stylers: [{ color: land }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: label }] },
  { elementType: "labels.text.stroke", stylers: [{ color: halo }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: minor }] },
  { featureType: "road.arterial", elementType: "geometry", stylers: [{ color: road }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: road }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: water }] },
];

/** Google Maps drawn in the logo's blues. */
export const MAP_LIGHT = style("#D5E5F0", "#FFFFFF", "#E9F2F8", "#A5D3E6", "#05346C", "#D5E5F0");
export const MAP_DARK = style("#0A2A4C", "#2C5C8C", "#113760", "#06466A", "#CFE6F1", "#0A2A4C");

/** Heat runs pale teal to navy in light mode; the darkest shade is the most reports. */
export const HEAT_LIGHT = {
  colors: ["rgba(10,141,187,0)", "rgba(10,141,187,0.55)", "rgba(9,84,151,0.8)", "rgba(5,52,108,0.95)"],
  startPoints: [0.01, 0.2, 0.55, 1],
  colorMapSize: 256,
};
export const HEAT_DARK = {
  colors: ["rgba(10,141,187,0)", "rgba(10,141,187,0.6)", "rgba(108,195,230,0.85)", "rgba(255,255,255,0.95)"],
  startPoints: [0.01, 0.2, 0.55, 1],
  colorMapSize: 256,
};
