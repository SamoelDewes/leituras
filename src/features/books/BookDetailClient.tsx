"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  BookX,
  Calendar,
  CheckCircle2,
  Loader2,
  Pencil,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn, formatNumberBR, getTodayISO } from "@/lib/utils";
import { StarRating } from "@/components/ui/StarRating";
import type { Book, BookStatus } from "@/types/database";

interface BookDetailClientProps {
  initialBook: Book;
}

const STATUS_BADGE: Record<
  BookStatus,
  { label: string; className: string }
> = {
  unread: {
    label: "Não lido",
    className: "bg-[var(--pastel-indigo-soft)] text-[var(--pastel-indigo)]",
  },
  reading: {
    label: "Lendo",
    className: "bg-[var(--pastel-peach-soft)] text-[#C97B23]",
  },
  read: {
    label: "Lido",
    className: "bg-[var(--pastel-mint-soft)] text-[#1E8258]",
  },
  abandoned: {
    label: "Abandonado",
    className: "bg-[#EAECEF] text-[#5F6782]",
  },
};

export function BookDetailClient({ initialBook }: BookDetailClientProps) {
  const router = useRouter();
  const [book, setBook] = useState<Book>(initialBook);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function patchBook(updates: Partial<Book>, message?: string) {
    setUpdating(true);
    setFeedback(null);
    try {
      const supabase = createClient();
      const { data, error } = await supabase
        .from("books")
        .update(updates)
        .eq("id", book.id)
        .select("*, author:authors(id, name)")
        .single();

      if (error) throw error;
      setBook(data as Book);
      if (message) setFeedback(message);
      router.refresh();
    } finally {
      setUpdating(false);
    }
  }

  async function handleToggleRead() {
    if (book.status === "read") {
      await patchBook(
        { status: "unread", finished_at: null },
        "Livro marcado como não lido."
      );
    } else {
      await patchBook(
        {
          status: "read",
          finished_at: book.finished_at ?? getTodayISO(),
          abandoned_at: null,
        },
        'Marcado como "Lido"! O selo verde já está na capa.'
      );
    }
  }

  async function handleToggleAbandoned() {
    if (book.status === "abandoned") {
      await patchBook(
        { status: "unread", abandoned_at: null },
        "Livro devolvido para a Estante."
      );
    } else {
      await patchBook(
        {
          status: "abandoned",
          abandoned_at: getTodayISO(),
          finished_at: null,
        },
        'Movido para a aba "Abandonados".'
      );
    }
  }

  async function handleRatingChange(nextRating: number | null) {
    setBook((prev) => ({ ...prev, rating: nextRating }));
    await patchBook({ rating: nextRating });
  }

  async function handleDelete() {
    if (!window.confirm(`Deseja realmente excluir "${book.title}"?`)) return;
    setDeleting(true);
    const supabase = createClient();
    const { error } = await supabase.from("books").delete().eq("id", book.id);
    if (!error) {
      router.push("/estante");
      router.refresh();
    } else {
      setDeleting(false);
    }
  }

  const badge = STATUS_BADGE[book.status];

  return (
    <div className="px-5 pb-8 space-y-5">
      {/* Capa + Metadados */}
      <section className="flex flex-col items-center text-center">
        <div className="relative w-40 aspect-[2/3] rounded-[18px] overflow-hidden bg-white border border-[var(--border-soft)] shadow-[0_14px_34px_rgba(34,48,96,0.12)] mb-4">
          {book.cover_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={book.cover_url}
              alt={book.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[var(--pastel-indigo-soft)] via-white to-[var(--pastel-peach-soft)] p-4 flex flex-col items-center justify-center gap-2">
              <BookOpen className="w-8 h-8 text-[var(--pastel-indigo)]" />
              <span className="text-xs font-bold text-[var(--text-primary)]">
                {book.title}
              </span>
            </div>
          )}

          {book.status === "read" && (
            <div className="absolute top-[14px] -right-[28px] w-[104px] rotate-45 bg-[var(--badge-read)] text-white text-[11px] font-extrabold tracking-wide text-center py-0.5 shadow-md">
              Lido
            </div>
          )}
        </div>

        <span
          className={cn(
            "inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold mb-2",
            badge.className
          )}
        >
          {badge.label}
        </span>

        <h2 className="text-xl font-extrabold text-[var(--text-primary)] leading-snug">
          {book.title}
        </h2>
        <p className="text-sm font-medium text-[var(--text-secondary)] mt-0.5">
          {book.author?.name || "Autor não informado"}
        </p>

        <div className="flex items-center justify-center gap-4 mt-3 text-xs font-semibold text-[var(--text-secondary)]">
          <span>{formatNumberBR(book.page_count)} páginas</span>
          {book.finished_at && book.status === "read" && (
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              Lido em{" "}
              {new Date(`${book.finished_at}T12:00:00`).toLocaleDateString(
                "pt-BR"
              )}
            </span>
          )}
        </div>
      </section>

      {feedback && (
        <div className="rounded-2xl bg-[var(--pastel-mint-soft)] border border-[var(--badge-read)]/30 px-4 py-3 text-xs font-semibold text-[#1D7A52] text-center">
          {feedback}
        </div>
      )}

      {/* Avaliação interativa em estrelas */}
      <section className="rounded-[26px] bg-white border border-[var(--border-soft)] p-5 shadow-[0_6px_20px_rgba(34,48,96,0.04)] text-center space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Sua avaliação
          </span>
          <span className="text-sm font-extrabold text-[var(--text-primary)]">
            {book.rating
              ? `${Number(book.rating).toFixed(1).replace(".", ",")} / 5`
              : "Toque nas estrelas"}
          </span>
        </div>
        <div className="flex justify-center py-1">
          <StarRating
            value={book.rating ? Number(book.rating) : null}
            onChange={handleRatingChange}
            size="lg"
            interactive
            allowHalf
          />
        </div>
        <p className="text-[11px] text-[var(--text-secondary)]">
          Toque na metade esquerda para meia estrela ou na direita para estrela
          inteira.
        </p>
      </section>

      {/* Ações rápidas: Marcar como Lido / Mover para Abandonados */}
      <section className="grid grid-cols-1 gap-2.5">
        <button
          type="button"
          disabled={updating}
          onClick={handleToggleRead}
          className={cn(
            "w-full flex items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold transition cursor-pointer disabled:opacity-60",
            book.status === "read"
              ? "bg-white border border-[var(--border-soft)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
              : "bg-[var(--badge-read)] hover:bg-[#2A9D6D] text-white shadow-[0_8px_20px_rgba(52,179,126,0.28)]"
          )}
        >
          {updating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <CheckCircle2 className="w-4 h-4" />
          )}
          {book.status === "read"
            ? 'Remover selo "Lido"'
            : 'Marcar como "Lido"'}
        </button>

        <button
          type="button"
          disabled={updating}
          onClick={handleToggleAbandoned}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-white border border-[var(--border-soft)] hover:bg-[#EEF0F7] text-[var(--text-secondary)] py-3.5 text-sm font-bold transition cursor-pointer disabled:opacity-60"
        >
          {book.status === "abandoned" ? (
            <>
              <RotateCcw className="w-4 h-4" />
              Voltar para a Estante
            </>
          ) : (
            <>
              <BookX className="w-4 h-4" />
              Mover para Abandonados
            </>
          )}
        </button>
      </section>

      {/* Anotações / Resenha */}
      {book.review && (
        <section className="rounded-[24px] bg-white border border-[var(--border-soft)] p-5 shadow-[0_4px_16px_rgba(34,48,96,0.03)] space-y-1.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Anotações / Resenha
          </h3>
          <p className="text-sm text-[var(--text-primary)] whitespace-pre-line leading-relaxed">
            {book.review}
          </p>
        </section>
      )}

      {/* Editar / Excluir */}
      <section className="grid grid-cols-2 gap-3 pt-1">
        <Link
          href={`/estante/${book.id}/editar`}
          className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--pastel-indigo-soft)] text-[var(--pastel-indigo)] py-3 text-xs font-bold hover:opacity-90 transition"
        >
          <Pencil className="w-3.5 h-3.5" />
          Editar livro
        </Link>
        <button
          type="button"
          disabled={deleting}
          onClick={handleDelete}
          className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--pastel-coral-soft)] text-[#C95246] py-3 text-xs font-bold hover:opacity-90 transition cursor-pointer disabled:opacity-60"
        >
          {deleting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Trash2 className="w-3.5 h-3.5" />
          )}
          Excluir
        </button>
      </section>
    </div>
  );
}
