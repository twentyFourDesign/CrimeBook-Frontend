import type { ColorPalette } from "../theme/colors";

const CRIME_LABELS: Record<string, string> = {
  SUSPICIOUS_ACTIVITY: "Suspicious activity",
  OTHER: "Something else",
};

/** "DOMESTIC_VIOLENCE" to "Domestic violence" */
export function sentenceCase(value: string) {
  const s = value.replace(/_/g, " ").trim().toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function crimeLabel(r: { crimeCategory: string; otherCrimeType?: string | null; title?: string | null }) {
  if (r.title?.trim()) return r.title.trim();
  if (r.crimeCategory === "OTHER" && r.otherCrimeType) return r.otherCrimeType;
  return CRIME_LABELS[r.crimeCategory] ?? sentenceCase(r.crimeCategory);
}

const STATUS: Record<string, { label: string; tone: "text" | "success" | "warning" | "danger" | "textSecondary" }> = {
  SUBMITTED: { label: "New", tone: "text" },
  COMMUNITY_CONFIRMED: { label: "Confirmed by neighbours", tone: "text" },
  POLICE_VERIFIED: { label: "Verified by police", tone: "success" },
  UNDER_INVESTIGATION: { label: "Being investigated", tone: "text" },
  POLICE_RESOLVED: { label: "Resolved by police", tone: "success" },
  RESOLVED: { label: "Resolved", tone: "success" },
  REJECTED: { label: "Rejected", tone: "danger" },
  ARCHIVED: { label: "Archived", tone: "textSecondary" },
};

export function statusLabel(status: string) {
  return STATUS[status]?.label ?? sentenceCase(status);
}

export function statusColor(status: string, colors: ColorPalette) {
  return colors[STATUS[status]?.tone ?? "text"];
}

/** "31 Dec 2026" */
export function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** "31 Dec 2026, 14:05" */
export function dateTime(iso: string) {
  return `${shortDate(iso)}, ${new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
}
