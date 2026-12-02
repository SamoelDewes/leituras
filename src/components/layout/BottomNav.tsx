"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, UserRound } from "lucide-react";
import {
  BookshelfIcon,
  ChallengesFlagBookIcon,
} from "@/components/icons/LumiIcons";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  {
    href: "/estante",
    label: "Estante",
    icon: BookshelfIcon,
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

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed bottom-0 inset-x-0 z-40 pointer-events-none"
    >
      <div className="mx-auto max-w-md px-3 pb-2 safe-bottom">
        <div className="pointer-events-auto flex items-center justify-around rounded-[28px] bg-white/95 backdrop-blur-md border border-[var(--border-soft)] shadow-[0_8px_30px_rgba(34,48,96,0.08)] px-2 py-1.5">
          {NAV_ITEMS.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 rounded-2xl px-4 py-1.5 transition-all duration-200 min-w-[68px]",
                  isActive
                    ? "bg-[var(--pastel-coral-soft)] text-[#E06E5E]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                )}
              >
                <Icon className="w-[22px] h-[22px]" />
                <span className="text-[11px] font-semibold tracking-tight">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
