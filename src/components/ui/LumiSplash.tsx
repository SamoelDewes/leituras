import { LumiSplashSnow } from "@/components/ui/LumiSplashSnow";
import { cn } from "@/lib/utils";

interface LumiSplashProps {
  variant?: "fullscreen" | "page";
  message?: string;
  fadingOut?: boolean;
  snow?: boolean;
  className?: string;
}

export function LumiSplash({
  variant = "fullscreen",
  message = "Abrindo seu cantinho mágico...",
  fadingOut = false,
  snow = true,
  className,
}: LumiSplashProps) {
  const isFullscreen = variant === "fullscreen";

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        isFullscreen
          ? "fixed inset-0 z-50 flex flex-col items-center justify-center px-6 bg-[var(--bg-app)] overflow-hidden transition-all duration-300 ease-out"
          : "flex-1 min-h-[70dvh] flex flex-col items-center justify-center px-6 py-12 relative overflow-hidden",
        fadingOut && "opacity-0 scale-[1.02] pointer-events-none",
        className
      )}
    >
      {/* Halo luminoso quente característico do Lumi */}
      <div
        aria-hidden="true"
        className="lumi-ambient-orb animate-lumi-aura pointer-events-none absolute left-1/2 top-1/2 w-[380px] h-[380px] rounded-full blur-[44px]"
      />

      {snow && (
        <LumiSplashSnow positioning={isFullscreen ? "absolute" : "fixed"} />
      )}

      <div className="relative z-10 flex flex-col items-center text-center">
        {/* Ícone com halo dourado animado */}
        <div className="relative flex items-center justify-center mb-5">
          <div
            aria-hidden="true"
            className="absolute inset-0 -m-4 rounded-[38px] bg-[radial-gradient(circle,rgba(252,230,138,0.42)_0%,rgba(245,213,101,0.12)_55%,transparent_75%)] blur-lg animate-lumi-glow"
          />
          <div className="relative w-24 h-24 rounded-[28px] bg-[#08080a] shadow-[0_14px_38px_rgba(0,0,0,0.7)] border border-white/14 flex items-center justify-center p-2.5 overflow-hidden animate-lumi-float">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/icon-512.png"
              alt="Lumi"
              className="w-full h-full object-contain contrast-125 invert mix-blend-screen"
            />
          </div>
        </div>

        <h2 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
          Lumi
        </h2>
        <p className="mt-1.5 text-sm font-medium text-[var(--text-secondary)]">
          {message}
        </p>

        {/* Indicador de carregamento em 3 pontos luminosos */}
        <div
          aria-hidden="true"
          className="mt-6 flex items-center justify-center gap-2"
        >
          <span
            className="w-2.5 h-2.5 rounded-full bg-[var(--lumi-gold)] animate-lumi-dot"
            style={{ animationDelay: "0ms" }}
          />
          <span
            className="w-2.5 h-2.5 rounded-full bg-[var(--accent-amber)] animate-lumi-dot"
            style={{ animationDelay: "160ms" }}
          />
          <span
            className="w-2.5 h-2.5 rounded-full bg-[var(--lumi-gold-bright)] animate-lumi-dot"
            style={{ animationDelay: "320ms" }}
          />
        </div>
      </div>
    </div>
  );
}
