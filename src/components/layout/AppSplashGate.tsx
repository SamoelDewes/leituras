"use client";

import { useEffect, useState } from "react";
import { LumiSplash } from "@/components/ui/LumiSplash";

type SplashPhase = "visible" | "fading" | "hidden";

const SPLASH_SESSION_KEY = "lumi_splash_shown";

export function AppSplashGate() {
  const [phase, setPhase] = useState<SplashPhase>("visible");

  useEffect(() => {
    let alreadyShown = false;
    try {
      alreadyShown = sessionStorage.getItem(SPLASH_SESSION_KEY) === "1";
      if (!alreadyShown) {
        sessionStorage.setItem(SPLASH_SESSION_KEY, "1");
      }
    } catch {
      // Ignora erro caso sessionStorage esteja indisponível
    }

    const fadeDelay = alreadyShown ? 80 : 550;
    const hideDelay = alreadyShown ? 80 + 250 : 550 + 320;

    const fadeTimer = window.setTimeout(() => {
      setPhase("fading");
    }, fadeDelay);

    const hideTimer = window.setTimeout(() => {
      setPhase("hidden");
    }, hideDelay);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (phase === "hidden") {
    return null;
  }

  return (
    <LumiSplash
      variant="fullscreen"
      message="Abrindo seu cantinho mágico..."
      fadingOut={phase === "fading"}
    />
  );
}
