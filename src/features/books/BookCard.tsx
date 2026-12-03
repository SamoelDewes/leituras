"use client";

import Link from "next/link";
import { BookOpen } from "lucide-react";
import { StarRating } from "@/components/ui/StarRating";
import { BookStatusRibbon } from "@/features/books/BookStatusRibbon";
import type { Book } from "@/types/database";

interface BookCardProps {
  book: Book;
}

export function BookCard({ book }: BookCardProps) {
  const isReading = book.status === "reading";

  return (
    <Link
      href={`/estante/${book.id}`}
      className="group flex flex-col items-center focus:outline-none"
    >
      {/* Capa vertical 2:3 */}
      <div className="relative w-full aspect-[2/3] rounded-[14px] overflow-hidden bg-[#141418] border border-white/10 shadow-[0_10px_24px_rgba(0,0,0,0.55)] group-active:scale-[0.97] transition-transform">
        {book.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={book.cover_url}
            alt={book.title}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#1d1c19] via-[#131317] to-[#221d12] p-2.5 flex flex-col items-center justify-center text-center gap-1.5">
            <BookOpen className="w-5 h-5 text-[var(--lumi-gold)]/75" />
            <span className="text-[11px] font-bold text-[var(--text-primary)] line-clamp-3 leading-tight">
              {book.title}
            </span>
          </div>
        )}

        {/* Faixa / Post-it de status estilo Kindle no canto superior direito */}
        <BookStatusRibbon status={book.status} size="sm" />

        {/* Tag discreta para Lendo */}
        {isReading && (
          <span className="absolute top-1.5 left-1.5 rounded-full bg-[var(--accent-amber)] text-[var(--lumi-gold-text)] text-[9px] font-extrabold px-2 py-0.5 shadow-xs">
            Lendo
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
