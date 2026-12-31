import type { IconName } from "../components/common/Icon";

/** One icon per crime category, so the same crime looks the same on every screen. */
export const CRIME_ICONS = {
  HOMICIDE: "skull",
  ASSAULT: "assault",
  ROBBERY: "robbery",
  BURGLARY: "burglary",
  THEFT: "theft",
  VEHICLE_CRIME: "car",
  ARSON: "flame",
  VANDALISM: "vandalism",
  DRUG_ACTIVITY: "drugs",
  FRAUD: "card",
  CYBERCRIME: "desktop",
  KIDNAPPING: "kidnapping",
  MISSING_PERSON: "missing-person",
  DOMESTIC_VIOLENCE: "domestic-violence",
  HARASSMENT: "harassment",
  STALKING: "stalking",
  TRAFFIC_CRIME: "traffic",
  DISTURBANCE: "volume-high",
  SUSPICIOUS_ACTIVITY: "eye",
  WEAPON_VIOLATION: "weapon",
  OTHER: "ellipsis-horizontal-circle",
} as const satisfies Record<string, IconName>;

export type CrimeCategory = keyof typeof CRIME_ICONS;

/** Categories come from the API, so an unknown one gets the "Other" icon. */
export function crimeIcon(category: string, variant: "solid" | "outline" = "solid"): IconName {
  const name = CRIME_ICONS[category as CrimeCategory] ?? CRIME_ICONS.OTHER;
  return variant === "outline" ? `${name}-outline` : name;
}
