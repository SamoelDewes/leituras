import { cn } from "@/lib/utils";

interface LumiSplashProps {
  variant?: "fullscreen" | "page";
  message?: string;
  fadingOut?: boolean;
  className?: string;
}

export function LumiSplash({
  variant = "fullscreen",
  message = "Abrindo seu cantinho mágico...",
  fadingOut = false,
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
      {/* Blobs pastéis suaves de fundo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[var(--pastel-indigo-soft)] blur-3xl opacity-80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-[var(--pastel-peach-soft)] blur-3xl opacity-90"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full bg-[var(--pastel-coral-soft)] blur-3xl opacity-60"
      />

      <div className="relative z-10 flex flex-col items-center text-center">
        {/* Ícone com halo pastel animado */}
        <div className="relative flex items-center justify-center mb-5">
          <div
            aria-hidden="true"
            className="absolute inset-0 -m-3 rounded-[36px] bg-gradient-to-tr from-[var(--pastel-indigo-soft)] via-[var(--pastel-peach-soft)] to-[var(--pastel-coral-soft)] blur-md animate-lumi-glow"
          />
          <div className="relative w-24 h-24 rounded-[28px] bg-white shadow-[0_14px_38px_rgba(34,48,96,0.12)] border border-[var(--border-soft)] flex items-center justify-center p-2.5 overflow-hidden animate-lumi-float">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/icon-512.png"
              alt="Lumi"
              className="w-full h-full object-contain"
            />
          </div>
        </div>

        <h2 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
          Lumi
        </h2>
        <p className="mt-1.5 text-sm font-medium text-[var(--text-secondary)]">
          {message}
        </p>

        {/* Indicador de carregamento em 3 pontinhos pastéis */}
        <div
          aria-hidden="true"
          className="mt-6 flex items-center justify-center gap-2"
        >
          <span
            className="w-2.5 h-2.5 rounded-full bg-[var(--pastel-indigo)] animate-lumi-dot"
            style={{ animationDelay: "0ms" }}
          />
          <span
            className="w-2.5 h-2.5 rounded-full bg-[var(--pastel-peach)] animate-lumi-dot"
            style={{ animationDelay: "160ms" }}
          />
          <span
            className="w-2.5 h-2.5 rounded-full bg-[var(--pastel-coral)] animate-lumi-dot"
            style={{ animationDelay: "320ms" }}
          />
        </div>
      </div>
    </div>
  );
}
