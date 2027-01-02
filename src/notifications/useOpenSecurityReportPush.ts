import { useEffect } from "react";
import { useRouter } from "expo-router";

type Response = { notification: { request: { content: { data?: Record<string, unknown> } } } };

/** Opens the reports when someone taps a "security report is ready" notification, also if that started the app. */
export function useOpenSecurityReportPush() {
  const router = useRouter();

  useEffect(() => {
    let sub: { remove: () => void } | null = null;
    let gone = false;

    (async () => {
      try {
        const Notifications = await import("expo-notifications");
        if (gone) return;
        const open = (response: Response | null) => {
          if (gone || response?.notification.request.content.data?.type !== "security_report") return;
          // So the same tap is not handled again the next time these screens load.
          Notifications.clearLastNotificationResponse();
          router.push("/(citizen)/security-reports");
        };
        sub = Notifications.addNotificationResponseReceivedListener(open);
        open(Notifications.getLastNotificationResponse());
      } catch (e) {
        console.warn("[push] could not watch for taps", e);
      }
    })();

    return () => {
      gone = true;
      sub?.remove();
    };
  }, [router]);
}
