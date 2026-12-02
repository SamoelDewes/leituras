import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  backHref?: string;
  rightSlot?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  subtitle,
  backHref,
  rightSlot,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-30 bg-[var(--bg-app)]/90 backdrop-blur-md px-5 pt-4 pb-3 safe-top flex items-center justify-between gap-3",
        className
      )}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {backHref && (
          <Link
            href={backHref}
            aria-label="Voltar"
            className="w-9 h-9 rounded-full bg-white border border-[var(--border-soft)] flex items-center justify-center text-[var(--text-primary)] shadow-xs hover:bg-[var(--bg-muted)] transition shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </Link>
        )}
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] truncate">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs text-[var(--text-secondary)] truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </header>
  );
}
