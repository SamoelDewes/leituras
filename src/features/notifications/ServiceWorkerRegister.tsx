"use client";

import { useEffect } from "react";
import { registerLumiServiceWorker } from "@/lib/push/client";

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    registerLumiServiceWorker().catch(() => {
      // Silencioso em navegadores ou contextos que bloqueiam Service Workers
    });
  }, []);

  return null;
}
