import { useSegments } from "expo-router";
import { TabBar } from "../common/TabBar";

const FEED = new Set([
  "community",
  "communities",
  "live-incidents",
  "police-verified",
  "police-appeals",
  "crime-archive",
  "create-group",
  "invites",
]);

/** Reporting and SOS are the two blocks on the Map tab, which is also the home screen. */
export function CitizenTabBar() {
  const leaf = String(useSegments().at(-1) ?? "");
  return (
    <TabBar
      tabs={[
        { label: "Map", icon: "map", href: "/(citizen)/home", active: ["home", "map", "assistant"].includes(leaf) },
        { label: "Reports", icon: "incident", href: "/(citizen)/my-reports", active: leaf === "my-reports" },
        { label: "Feed", icon: "newspaper", href: "/(citizen)/community", active: FEED.has(leaf) },
        { label: "Profile", icon: "person", href: "/(citizen)/profile", active: leaf === "profile" },
      ]}
    />
  );
}
