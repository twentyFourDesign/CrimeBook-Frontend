import { useSegments } from "expo-router";
import { TabBar } from "../common/TabBar";

export function PoliceTabBar() {
  const leaf = String(useSegments().at(-1) ?? "");
  return (
    <TabBar
      tabs={[
        { label: "Home", icon: "home", href: "/(police)/home", active: leaf === "home" },
        { label: "Incidents", icon: "incident", href: "/(police)/incidents", active: leaf === "incidents" },
        { label: "Map", icon: "map", href: "/(police)/map", active: leaf === "map" },
        { label: "Feed", icon: "newspaper", href: "/(police)/community", active: leaf === "community" },
        { label: "Cases", icon: "case-file", href: "/(police)/cases", active: leaf === "cases" },
      ]}
    />
  );
}
