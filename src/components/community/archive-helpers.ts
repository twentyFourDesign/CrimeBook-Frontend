import type { ArchiveIncident } from "../../auth/api";

export const sentence = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");

export const GROUPS: Record<string, string> = {
  JAS: "JAS",
  ISWAP: "ISWAP",
  BOKO_HARAM_UNSPECIFIED: "Boko Haram",
  BANDITS: "bandits",
  OTHER_ARMED_GROUP: "another armed group",
};

export const BASIS: Record<string, string> = {
  CLAIMED: "Claimed by",
  SUSPECTED: "Suspected:",
  DISPUTED: "Disputed. Blamed on",
};

export function formatDate(i: ArchiveIncident) {
  const part = (iso: string, day: boolean) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
      day: day ? "numeric" : undefined,
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
  if (i.datePrecision === "MONTH") return `${part(i.startDate, false)} (exact day not known)`;
  if (i.datePrecision === "RANGE") return `${part(i.startDate, true)} to ${part(i.endDate, true)}`;
  return part(i.startDate, true);
}

export function figure(name: string, min: number | null, max: number | null) {
  if (min === null || max === null) return null;
  return `${name}: ${min === max ? min : `${min} to ${max}`}`;
}

export function archiveFigures(i: ArchiveIncident) {
  return [
    figure("Killed", i.deathsMin, i.deathsMax),
    figure("Injured", i.injuredMin, i.injuredMax),
    figure("Abducted", i.abductedMin, i.abductedMax),
  ].filter((f): f is string => f !== null);
}

export function archiveGroup(i: ArchiveIncident) {
  const group = GROUPS[i.perpetrator];
  return group ? `${BASIS[i.attributionBasis] ?? "Blamed on"} ${group}` : "No group identified";
}

export function archivePlace(i: ArchiveIncident) {
  return [i.place, i.lga, i.state].filter(Boolean).join(", ");
}
