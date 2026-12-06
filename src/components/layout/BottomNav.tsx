"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, Timer, UserRound } from "lucide-react";
import { BookshelfIcon, ChallengesFlagBookIcon } from "@/components/icons/LumiIcons";
import { BottomNavCats } from "@/components/layout/BottomNavCats";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  {
    href: "/estante",
    label: "Estante",
    icon: BookshelfIcon,
  },
  {
    href: "/leitura",
    label: "Leitura",
    icon: Timer,
  },
  {
    href: "/desafios",
    label: "Desafios",
    icon: ChallengesFlagBookIcon,
  },
  {
    href: "/perfil",
    label: "Perfil",
    icon: UserRound,
  },
  {
    href: "/menu",
    label: "Menu",
    icon: LayoutGrid,
  },
];

export function BottomNav() {
  const pathname = usePathname();
  const activeTabIndex = NAV_ITEMS.findIndex(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed bottom-0 inset-x-0 z-40 pointer-events-none"
    >
      <div className="mx-auto max-w-md px-3 pb-2 safe-bottom">
        <div className="relative">
          <BottomNavCats
            activeTabIndex={activeTabIndex}
            tabCount={NAV_ITEMS.length}
          />
          <div className="relative z-10 pointer-events-auto flex items-center justify-between gap-1 rounded-[28px] bg-[#121216]/88 backdrop-blur-xl border border-white/10 shadow-[0_12px_36px_rgba(0,0,0,0.65)] px-1.5 py-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex-1 flex flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 py-1.5 transition-all duration-200 min-w-0",
                    isActive
                      ? "bg-[var(--lumi-gold-soft)] text-[var(--lumi-gold)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  )}
                >
                  <Icon className="w-[21px] h-[21px]" />
                  <span className="text-[10.5px] font-semibold tracking-tight truncate">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}
