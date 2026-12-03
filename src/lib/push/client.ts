export interface PushEnvironmentInfo {
  isIOS: boolean;
  isStandalone: boolean;
  supportsServiceWorker: boolean;
  supportsPush: boolean;
  supportsNotifications: boolean;
  needsIOSInstall: boolean;
  isSupported: boolean;
  permission: NotificationPermission | "unsupported";
  detectedTimezone: string;
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);

  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function detectPushEnvironment(): PushEnvironmentInfo {
  if (typeof window === "undefined") {
    return {
      isIOS: false,
      isStandalone: false,
      supportsServiceWorker: false,
      supportsPush: false,
      supportsNotifications: false,
      needsIOSInstall: false,
      isSupported: false,
      permission: "unsupported",
      detectedTimezone: "America/Sao_Paulo",
    };
  }

  const ua = navigator.userAgent || "";
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  const navStandalone = (navigator as Navigator & { standalone?: boolean })
    .standalone;
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    navStandalone === true;

  const supportsServiceWorker = "serviceWorker" in navigator;
  const supportsPush = "PushManager" in window;
  const supportsNotifications = "Notification" in window;

  const needsIOSInstall = isIOS && !isStandalone;
  const isSupported =
    supportsServiceWorker && supportsPush && supportsNotifications && !needsIOSInstall;

  const permission: NotificationPermission | "unsupported" =
    supportsNotifications ? Notification.permission : "unsupported";

  let detectedTimezone = "America/Sao_Paulo";
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz) detectedTimezone = tz;
  } catch {
    // Mantém fallback de Brasília
  }

  return {
    isIOS,
    isStandalone,
    supportsServiceWorker,
    supportsPush,
    supportsNotifications,
    needsIOSInstall,
    isSupported,
    permission,
    detectedTimezone,
  };
}

export async function registerLumiServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }

  const registration = await navigator.serviceWorker.register("/sw.js", {
    scope: "/",
    updateViaCache: "none",
  });

  await navigator.serviceWorker.ready;
  return registration;
}
