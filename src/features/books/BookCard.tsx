"use client";

import Link from "next/link";
import { BookOpen } from "lucide-react";
import { StarRating } from "@/components/ui/StarRating";
import type { Book } from "@/types/database";

interface BookCardProps {
  book: Book;
}

export function BookCard({ book }: BookCardProps) {
  const isRead = book.status === "read";
  const isReading = book.status === "reading";
  const isAbandoned = book.status === "abandoned";

  return (
    <Link
      href={`/estante/${book.id}`}
      className="group flex flex-col items-center focus:outline-none"
    >
      {/* Capa vertical 2:3 */}
      <div className="relative w-full aspect-[2/3] rounded-[14px] overflow-hidden bg-white border border-[var(--border-soft)] shadow-[0_6px_16px_rgba(34,48,96,0.08)] group-active:scale-[0.97] transition-transform">
        {book.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={book.cover_url}
            alt={book.title}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[var(--pastel-indigo-soft)] via-white to-[var(--pastel-peach-soft)] p-2.5 flex flex-col items-center justify-center text-center gap-1.5">
            <BookOpen className="w-5 h-5 text-[var(--pastel-indigo)]/70" />
            <span className="text-[11px] font-bold text-[var(--text-primary)] line-clamp-3 leading-tight">
              {book.title}
            </span>
          </div>
        )}

        {/* Faixa / Post-it verde "Lido" estilo Kindle no canto superior direito */}
        {isRead && (
          <div
            aria-label="Lido"
            className="absolute top-[11px] -right-[26px] w-[86px] rotate-45 bg-[var(--badge-read)] text-white text-[9.5px] font-extrabold tracking-wide text-center py-[2.5px] shadow-[0_2px_6px_rgba(0,0,0,0.22)]"
          >
            Lido
          </div>
        )}

        {/* Tag discreta para Lendo ou Abandonado */}
        {isReading && (
          <span className="absolute top-1.5 left-1.5 rounded-full bg-[var(--pastel-peach)] text-white text-[9px] font-bold px-2 py-0.5 shadow-xs">
            Lendo
          </span>
        )}
        {isAbandoned && (
          <span className="absolute top-1.5 left-1.5 rounded-full bg-[#6F7896]/90 text-white text-[9px] font-bold px-2 py-0.5 shadow-xs">
            Abandonado
          </span>
        )}
      </div>

      {/* Estrelas abaixo da capa */}
      <div className="mt-1.5 flex items-center justify-center">
        <StarRating value={book.rating} size="xs" />
      </div>

      {/* Título discreto para fácil reconhecimento */}
      <p className="mt-0.5 w-full text-center text-[11px] font-semibold text-[var(--text-primary)] line-clamp-1 px-0.5">
        {book.title}
      </p>
    </Link>
  );
}
