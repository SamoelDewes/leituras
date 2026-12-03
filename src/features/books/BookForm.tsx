"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { compressImageFile } from "@/lib/image-compression";
import { cn, getTodayISO } from "@/lib/utils";
import { StarRating } from "@/components/ui/StarRating";
import { BookStatusRibbon } from "@/features/books/BookStatusRibbon";
import type { Author, Book, BookStatus } from "@/types/database";

interface BookFormProps {
  userId: string;
  initialAuthors: Author[];
  initialBook?: Book;
}

const STATUS_OPTIONS: { value: BookStatus; label: string; activeClass: string }[] = [
  {
    value: "unread",
    label: "Não lido",
    activeClass: "bg-[var(--lumi-gold)] text-[var(--lumi-gold-text)] border-transparent",
  },
  {
    value: "reading",
    label: "Lendo",
    activeClass: "bg-[var(--accent-amber)] text-[var(--lumi-gold-text)] border-transparent",
  },
  {
    value: "read",
    label: "Lido",
    activeClass: "bg-[var(--badge-read)] text-white border-transparent",
  },
  {
    value: "abandoned",
    label: "Abandonado",
    activeClass: "bg-[var(--badge-abandoned)] text-white border-transparent",
  },
];

export function BookForm({
  userId,
  initialAuthors,
  initialBook,
}: BookFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [authors, setAuthors] = useState<Author[]>(initialAuthors);
  const [title, setTitle] = useState(initialBook?.title ?? "");
  const [authorId, setAuthorId] = useState(initialBook?.author_id ?? "");
  const [pageCount, setPageCount] = useState(
    initialBook?.page_count ? String(initialBook.page_count) : ""
  );
  const [status, setStatus] = useState<BookStatus>(
    initialBook?.status ?? "unread"
  );
  const [rating, setRating] = useState<number | null>(
    initialBook?.rating ?? null
  );
  const [finishedAt, setFinishedAt] = useState(
    initialBook?.finished_at ?? getTodayISO()
  );
  const [review, setReview] = useState(initialBook?.review ?? "");

  const [coverPreview, setCoverPreview] = useState<string | null>(
    initialBook?.cover_url ?? null
  );
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [removeExistingCover, setRemoveExistingCover] = useState(false);

  // Criação rápida de autor inline
  const [showQuickAuthor, setShowQuickAuthor] = useState(false);
  const [quickAuthorName, setQuickAuthorName] = useState("");
  const [creatingAuthor, setCreatingAuthor] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverFile(file);
    setRemoveExistingCover(false);
    const objectUrl = URL.createObjectURL(file);
    setCoverPreview(objectUrl);
  }

  async function handleQuickAuthor() {
    const trimmed = quickAuthorName.trim();
    if (!trimmed) return;
    setCreatingAuthor(true);
    try {
      const supabase = createClient();
      const { data, error: insertError } = await supabase
        .from("authors")
        .insert({ user_id: userId, name: trimmed })
        .select("*")
        .single();

      if (insertError) throw insertError;

      setAuthors((prev) =>
        [...prev, data].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
      );
      setAuthorId(data.id);
      setQuickAuthorName("");
      setShowQuickAuthor(false);
    } catch {
      setError("Não foi possível adicionar o autor.");
    } finally {
      setCreatingAuthor(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Informe o título do livro.");
      return;
    }

    const parsedPages = pageCount.trim() ? parseInt(pageCount, 10) : 0;
    if (Number.isNaN(parsedPages) || parsedPages < 0) {
      setError("Informe um número de páginas válido.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      let finalCoverUrl = removeExistingCover
        ? null
        : (initialBook?.cover_url ?? null);

      if (coverFile) {
        const compressed = await compressImageFile(coverFile, {
          maxWidth: 720,
          maxHeight: 1080,
          quality: 0.84,
        });
        const ext = compressed.type === "image/webp" ? "webp" : "jpg";
        const filePath = `${userId}/${crypto.randomUUID()}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("book-covers")
          .upload(filePath, compressed, {
            contentType: compressed.type || "image/webp",
            upsert: true,
          });

        if (uploadError) {
          throw new Error(
            "Erro ao enviar a imagem da capa. Verifique o bucket 'book-covers' no Supabase."
          );
        }

        const { data: publicData } = supabase.storage
          .from("book-covers")
          .getPublicUrl(filePath);
        finalCoverUrl = publicData.publicUrl;
      }

      const payload = {
        user_id: userId,
        title: title.trim(),
        author_id: authorId || null,
        cover_url: finalCoverUrl,
        page_count: parsedPages,
        status,
        rating,
        review: review.trim() || null,
        finished_at: status === "read" ? finishedAt || getTodayISO() : null,
        abandoned_at: status === "abandoned" ? getTodayISO() : null,
      };

      if (initialBook) {
        const { error: updateError } = await supabase
          .from("books")
          .update(payload)
          .eq("id", initialBook.id);
        if (updateError) throw updateError;
        router.push(`/estante/${initialBook.id}`);
      } else {
        const { error: insertError } = await supabase
          .from("books")
          .insert(payload);
        if (insertError) throw insertError;
        router.push(
          status === "abandoned" ? "/estante?aba=abandonados" : "/estante"
        );
      }

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar o livro. Tente novamente."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="px-5 pb-8 space-y-5">
      {/* Upload da Capa */}
      <div className="flex flex-col items-center">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="relative w-36 aspect-[2/3] rounded-2xl bg-[var(--bg-surface)] backdrop-blur-md border-2 border-dashed border-[var(--border-warm)] shadow-[0_14px_32px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col items-center justify-center gap-2 text-[var(--text-secondary)] hover:border-[var(--lumi-gold)] transition cursor-pointer group"
        >
          {coverPreview ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={coverPreview}
                alt="Prévia da capa"
                className="w-full h-full object-cover"
              />
              <BookStatusRibbon status={status} size="md" />
              <span className="absolute inset-x-0 bottom-0 bg-black/75 text-white text-[11px] font-semibold py-1.5 text-center backdrop-blur-xs">
                Trocar capa
              </span>
            </>
          ) : (
            <>
              <span className="w-11 h-11 rounded-2xl bg-[var(--lumi-gold-soft)] text-[var(--lumi-gold)] flex items-center justify-center">
                <Camera className="w-5 h-5" />
              </span>
              <span className="text-xs font-semibold text-[var(--text-primary)] px-3 text-center">
                Subir capa do livro
              </span>
            </>
          )}
        </button>

        {coverPreview && (
          <button
            type="button"
            onClick={() => {
              setCoverPreview(null);
              setCoverFile(null);
              setRemoveExistingCover(true);
              if (fileInputRef.current) fileInputRef.current.value = "";
            }}
            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-coral)] hover:underline cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Remover capa
          </button>
        )}
      </div>

      {/* Dados Principais */}
      <div className="rounded-[26px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] p-5 shadow-[0_12px_32px_rgba(0,0,0,0.4)] space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="book-title"
            className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] pl-1"
          >
            Título do livro *
          </label>
          <input
            id="book-title"
            type="text"
            placeholder="Ex.: Tempestade de Ônix"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-2xl border border-[var(--border-soft)] bg-black/40 px-4 py-3 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 outline-none focus:border-[var(--border-warm)] focus:bg-black/60 transition"
          />
        </div>

        {/* Autor + Atalho rápido */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between px-1">
            <label
              htmlFor="book-author"
              className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]"
            >
              Autor(a)
            </label>
            <button
              type="button"
              onClick={() => setShowQuickAuthor((prev) => !prev)}
              className="text-xs font-bold text-[var(--lumi-gold)] inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Novo autor
            </button>
          </div>

          {showQuickAuthor && (
            <div className="flex gap-2 p-2.5 rounded-2xl bg-[var(--lumi-gold-soft)] border border-[var(--border-warm)]">
              <input
                type="text"
                placeholder="Nome do(a) autor(a)"
                value={quickAuthorName}
                onChange={(e) => setQuickAuthorName(e.target.value)}
                className="flex-1 rounded-xl bg-black/50 text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 px-3 py-2 text-xs font-medium outline-none border border-[var(--border-soft)]"
              />
              <button
                type="button"
                disabled={creatingAuthor}
                onClick={handleQuickAuthor}
                className="rounded-xl bg-[var(--lumi-gold)] text-[var(--lumi-gold-text)] px-3 py-2 text-xs font-extrabold flex items-center gap-1 cursor-pointer disabled:opacity-60"
              >
                {creatingAuthor ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                Add
              </button>
            </div>
          )}

          <select
            id="book-author"
            value={authorId}
            onChange={(e) => setAuthorId(e.target.value)}
            className="w-full rounded-2xl border border-[var(--border-soft)] bg-black/40 px-4 py-3 text-sm font-medium text-[var(--text-primary)] outline-none focus:border-[var(--border-warm)] focus:bg-black/60 transition"
          >
            <option value="">Selecionar autor(a)...</option>
            {authors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>

        {/* Número de páginas */}
        <div className="space-y-1.5">
          <label
            htmlFor="book-pages"
            className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] pl-1"
          >
            Número de páginas
          </label>
          <input
            id="book-pages"
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="Ex.: 432"
            value={pageCount}
            onChange={(e) => setPageCount(e.target.value)}
            className="w-full rounded-2xl border border-[var(--border-soft)] bg-black/40 px-4 py-3 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 outline-none focus:border-[var(--border-warm)] focus:bg-black/60 transition"
          />
          <p className="text-[11px] text-[var(--text-secondary)] pl-1">
            Somado automaticamente nas páginas lidas do seu Perfil.
          </p>
        </div>

        {/* Status */}
        <div className="space-y-2">
          <span className="block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] pl-1">
            Situação na estante
          </span>
          <div className="grid grid-cols-2 gap-2">
            {STATUS_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setStatus(option.value)}
                className={cn(
                  "rounded-2xl border px-3 py-2.5 text-xs font-bold transition cursor-pointer",
                  status === option.value
                    ? option.activeClass
                    : "bg-black/35 border-[var(--border-soft)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Data de leitura quando marcado como Lido */}
        {status === "read" && (
          <div className="space-y-1.5">
            <label
              htmlFor="finished-at"
              className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] pl-1"
            >
              Quando você terminou de ler?
            </label>
            <input
              id="finished-at"
              type="date"
              value={finishedAt}
              onChange={(e) => setFinishedAt(e.target.value)}
              className="w-full rounded-2xl border border-[var(--border-soft)] bg-black/40 px-4 py-3 text-sm font-medium text-[var(--text-primary)] outline-none focus:border-[var(--badge-read)] focus:bg-black/60 transition"
            />
          </div>
        )}

        {/* Avaliação em estrelas */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Avaliação em estrelas
            </span>
            <span className="text-xs font-bold text-[var(--text-primary)]">
              {rating ? `${rating.toFixed(1).replace(".", ",")} ★` : "Sem nota"}
            </span>
          </div>
          <div className="flex items-center justify-between rounded-2xl bg-black/40 border border-[var(--border-soft)] px-4 py-3">
            <StarRating
              value={rating}
              onChange={setRating}
              size="lg"
              interactive
              allowHalf
            />
            {rating !== null && (
              <button
                type="button"
                onClick={() => setRating(null)}
                className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Limpar
              </button>
            )}
          </div>
        </div>

        {/* Resenha / Notas */}
        <div className="space-y-1.5">
          <label
            htmlFor="book-review"
            className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] pl-1"
          >
            Anotações / Resenha (opcional)
          </label>
          <textarea
            id="book-review"
            rows={3}
            placeholder="O que você achou do livro? Frases marcantes..."
            value={review}
            onChange={(e) => setReview(e.target.value)}
            className="w-full rounded-2xl border border-[var(--border-soft)] bg-black/40 px-4 py-3 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 outline-none focus:border-[var(--border-warm)] focus:bg-black/60 transition resize-none"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-[var(--accent-coral-soft)] border border-[var(--accent-coral)]/40 px-4 py-3 text-xs font-medium text-[var(--accent-coral)]">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[var(--lumi-gold)] hover:bg-[var(--lumi-gold-bright)] text-[var(--lumi-gold-text)] font-extrabold py-4 text-sm shadow-[0_10px_28px_rgba(245,213,101,0.22)] transition cursor-pointer disabled:opacity-60"
      >
        {saving ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Salvando...
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4" />
            {initialBook ? "Salvar alterações" : "Salvar na Estante"}
          </>
        )}
      </button>
    </form>
  );
}
