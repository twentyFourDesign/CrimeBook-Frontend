import { crimeLabel } from "../../constants/labels";
import type { FeedReportItem } from "../../auth/types";

export function getCategoryLabel(item: FeedReportItem) {
  return crimeLabel(item);
}

export function getConfirmations(item: FeedReportItem) {
  const n = item.communityConfirmCount;
  return n > 0 ? `Confirmed by ${n} ${n === 1 ? "person" : "people"}` : "Not confirmed yet";
}

/** Resolved / closed — hidden from live community feed. */
export const LIVE_EXCLUDED_STATUSES = [
  "RESOLVED",
  "POLICE_RESOLVED",
  "REJECTED",
  "ARCHIVED",
] as const;

export function isLiveFeedItem(item: FeedReportItem): boolean {
  if (isArchiveFeedItem(item)) return false;
  return !(LIVE_EXCLUDED_STATUSES as readonly string[]).includes(item.status);
}

/** Client-side guard when API is stale or segment param is ignored. */
export function isArchiveFeedItem(item: FeedReportItem): boolean {
  if (item.status === "ARCHIVED") return true;
  if (item.description?.includes("Nigeria Crime Archive 2010")) return true;
  if (item.otherCrimeType?.includes("State violence toll snapshot")) return true;
  return false;
}

export function filterFeedBySegment(
  reports: FeedReportItem[],
  segment: "live" | "verified" | "archive" | "all"
): FeedReportItem[] {
  if (segment === "archive") {
    return reports.filter((r) => isArchiveFeedItem(r));
  }

  const nonArchive = reports.filter((r) => !isArchiveFeedItem(r));

  if (segment === "live") {
    return nonArchive.filter((r) => isLiveFeedItem(r));
  }

  if (segment === "verified") {
    return nonArchive.filter(
      (r) => r.isPoliceVerified && isLiveFeedItem(r)
    );
  }

  return nonArchive;
}
