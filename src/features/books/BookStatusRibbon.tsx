import { cn } from "@/lib/utils";
import type { BookStatus } from "@/types/database";

interface BookStatusRibbonProps {
  status: BookStatus;
  size?: "sm" | "md";
}

const RIBBON_CONFIG: Partial<
  Record<
    BookStatus,
    {
      label: string;
      bgClass: string;
      textColorClass: string;
      smTextClass: string;
      mdTextClass: string;
    }
  >
> = {
  read: {
    label: "Lido",
    bgClass: "bg-[var(--badge-read)]",
    textColorClass: "text-white",
    smTextClass: "text-[9.5px] tracking-wide",
    mdTextClass: "text-[11px] tracking-wide",
  },
  unread: {
    label: "Não lido",
    bgClass: "bg-[var(--badge-unread)]",
    textColorClass: "text-[var(--lumi-gold-text)]",
    smTextClass: "text-[8.5px] tracking-normal",
    mdTextClass: "text-[10px] tracking-normal",
  },
  abandoned: {
    label: "Abandonado",
    bgClass: "bg-[var(--badge-abandoned)]",
    textColorClass: "text-white",
    smTextClass: "text-[7.5px] tracking-tight",
    mdTextClass: "text-[9px] tracking-tight",
  },
};

export function BookStatusRibbon({
  status,
  size = "sm",
}: BookStatusRibbonProps) {
  const config = RIBBON_CONFIG[status];
  if (!config) return null;

  return (
    <div
      aria-label={config.label}
      className={cn(
        "pointer-events-none select-none absolute rotate-45 flex items-center justify-center whitespace-nowrap font-extrabold leading-none shadow-[0_2px_8px_rgba(0,0,0,0.45)]",
        config.bgClass,
        config.textColorClass,
        size === "sm"
          ? "top-[16px] -right-[32px] w-[112px] h-[16px]"
          : "top-[20px] -right-[38px] w-[136px] h-[20px]",
        size === "sm" ? config.smTextClass : config.mdTextClass
      )}
    >
      {config.label}
    </div>
  );
}
