"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Check,
  ListPlus,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { ChallengesFlagBookIcon } from "@/components/icons/LumiIcons";
import type { Book, Challenge } from "@/types/database";

interface ChallengesViewProps {
  userId: string;
  initialChallenges: Challenge[];
  books: Pick<Book, "id" | "title" | "cover_url" | "status">[];
}

type ChallengeFilter = "todos" | "pendentes" | "concluidos";

export function ChallengesView({
  userId,
  initialChallenges,
  books,
}: ChallengesViewProps) {
  const router = useRouter();
  const currentYear = new Date().getFullYear();

  const [challenges, setChallenges] = useState<Challenge[]>(initialChallenges);
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [filter, setFilter] = useState<ChallengeFilter>("todos");

  const [showAddForm, setShowAddForm] = useState(false);
  const [bulkMode, setBulkMode] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [saving, setSaving] = useState(false);

  const availableYears = useMemo(() => {
    const years = new Set<number>([currentYear]);
    for (const c of challenges) years.add(c.year);
    return Array.from(years).sort((a, b) => b - a);
  }, [challenges, currentYear]);

  const yearChallenges = useMemo(
    () =>
      challenges
        .filter((c) => c.year === selectedYear)
        .sort((a, b) => a.sort_order - b.sort_order),
    [challenges, selectedYear]
  );

  const completedCount = yearChallenges.filter((c) => c.completed).length;
  const totalCount = yearChallenges.length;
  const progressPct =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const filtered = useMemo(() => {
    return yearChallenges.filter((c) => {
      if (filter === "pendentes") return !c.completed;
      if (filter === "concluidos") return c.completed;
      return true;
    });
  }, [yearChallenges, filter]);

  async function handleCreateSingle(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    setSaving(true);
    try {
      const supabase = createClient();
      const nextOrder = yearChallenges.length + 1;
      const { data, error } = await supabase
        .from("challenges")
        .insert({
          user_id: userId,
          year: selectedYear,
          title: trimmed,
          description: description.trim() || null,
          sort_order: nextOrder,
        })
        .select("*, book:books(id, title, cover_url)")
        .single();

      if (error) throw error;
      setChallenges((prev) => [...prev, data as Challenge]);
      setTitle("");
      setDescription("");
      setShowAddForm(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateBulk(e: React.FormEvent) {
    e.preventDefault();
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-•*\d.)\s]+/, "").trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    setSaving(true);
    try {
      const supabase = createClient();
      const baseOrder = yearChallenges.length;
      const rows = lines.map((line, idx) => ({
        user_id: userId,
        year: selectedYear,
        title: line,
        sort_order: baseOrder + idx + 1,
      }));

      const { data, error } = await supabase
        .from("challenges")
        .insert(rows)
        .select("*, book:books(id, title, cover_url)");

      if (error) throw error;
      setChallenges((prev) => [...prev, ...((data as Challenge[]) ?? [])]);
      setBulkText("");
      setBulkMode(false);
      setShowAddForm(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleCompleted(challenge: Challenge) {
    const nextCompleted = !challenge.completed;
    const completedAt = nextCompleted ? new Date().toISOString() : null;

    setChallenges((prev) =>
      prev.map((c) =>
        c.id === challenge.id
          ? { ...c, completed: nextCompleted, completed_at: completedAt }
          : c
      )
    );

    const supabase = createClient();
    await supabase
      .from("challenges")
      .update({ completed: nextCompleted, completed_at: completedAt })
      .eq("id", challenge.id);
    router.refresh();
  }

  async function handleLinkBook(challengeId: string, bookId: string) {
    const linked = books.find((b) => b.id === bookId) ?? null;
    const shouldComplete = Boolean(bookId);

    setChallenges((prev) =>
      prev.map((c) =>
        c.id === challengeId
          ? {
              ...c,
              book_id: bookId || null,
              book: linked
                ? { id: linked.id, title: linked.title, cover_url: linked.cover_url }
                : null,
              completed: shouldComplete ? true : c.completed,
            }
          : c
      )
    );

    const supabase = createClient();
    await supabase
      .from("challenges")
      .update({
        book_id: bookId || null,
        ...(shouldComplete
          ? { completed: true, completed_at: new Date().toISOString() }
          : {}),
      })
      .eq("id", challengeId);
    router.refresh();
  }

  async function handleDelete(challenge: Challenge) {
    if (!window.confirm(`Remover o desafio "${challenge.title}"?`)) return;
    setChallenges((prev) => prev.filter((c) => c.id !== challenge.id));
    const supabase = createClient();
    await supabase.from("challenges").delete().eq("id", challenge.id);
    router.refresh();
  }

  return (
    <div className="px-5 pt-4 pb-8 safe-top space-y-5">
      {/* Header com o ícone de bandeirinha em cima do livro */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="w-10 h-10 rounded-2xl bg-[var(--lumi-gold-soft)] text-[var(--lumi-gold)] flex items-center justify-center shadow-xs">
            <ChallengesFlagBookIcon className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)] leading-none">
              Desafios
            </h1>
            <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5">
              Diário do Clube do Livro
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Ano dos desafios"
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="rounded-full bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] outline-none cursor-pointer"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-full bg-[var(--lumi-gold)] hover:bg-[var(--lumi-gold-bright)] text-[var(--lumi-gold-text)] text-xs font-extrabold px-3.5 py-2 shadow-[0_6px_18px_rgba(245,213,101,0.2)] transition cursor-pointer"
          >
            {showAddForm ? (
              <X className="w-3.5 h-3.5" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            {showAddForm ? "Fechar" : "Novo"}
          </button>
        </div>
      </header>

      {/* Card de Progresso Lumi */}
      <section className="rounded-[26px] bg-gradient-to-br from-[#211d13]/95 via-[#181612]/90 to-[#141418]/95 backdrop-blur-md border border-white/12 text-[var(--text-primary)] p-5 shadow-[0_14px_34px_rgba(0,0,0,0.5)] space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[var(--lumi-gold)]/90">
              Progresso {selectedYear}
            </p>
            <p className="text-2xl font-extrabold mt-0.5">
              {completedCount}{" "}
              <span className="text-sm font-semibold text-[var(--text-secondary)]">
                de {totalCount} desafios
              </span>
            </p>
          </div>
          <span className="rounded-2xl bg-[var(--lumi-gold-soft)] text-[var(--lumi-gold)] px-3 py-1.5 text-sm font-extrabold">
            {progressPct}%
          </span>
        </div>

        <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[var(--accent-amber)] to-[var(--lumi-gold)] transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </section>

      {/* Formulário de Novo Desafio (individual ou colar lista do clube) */}
      {showAddForm && (
        <section className="rounded-[24px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.45)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              {bulkMode
                ? "Colar lista de desafios (1 por linha)"
                : "Adicionar desafio"}
            </h2>
            <button
              type="button"
              onClick={() => setBulkMode((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--lumi-gold)] cursor-pointer"
            >
              <ListPlus className="w-3.5 h-3.5" />
              {bulkMode ? "Modo individual" : "Colar vários"}
            </button>
          </div>

          {bulkMode ? (
            <form onSubmit={handleCreateBulk} className="space-y-3">
              <textarea
                rows={5}
                placeholder={
                  "Ex.:\nLer um livro com capa azul\nLer um livro de autor brasileiro\nLer um livro com mais de 400 páginas"
                }
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                className="w-full rounded-2xl border border-[var(--border-soft)] bg-black/40 px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 outline-none focus:border-[var(--border-warm)] focus:bg-black/60 resize-none"
              />
              <button
                type="submit"
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[var(--lumi-gold)] hover:bg-[var(--lumi-gold-bright)] text-[var(--lumi-gold-text)] text-xs font-extrabold py-3 cursor-pointer disabled:opacity-60"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Importar lista de desafios
              </button>
            </form>
          ) : (
            <form onSubmit={handleCreateSingle} className="space-y-3">
              <input
                type="text"
                placeholder="Ex.: Ler um livro com capa azul"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-2xl border border-[var(--border-soft)] bg-black/40 px-3.5 py-2.5 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 outline-none focus:border-[var(--border-warm)] focus:bg-black/60"
              />
              <input
                type="text"
                placeholder="Descrição ou regra (opcional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-2xl border border-[var(--border-soft)] bg-black/40 px-3.5 py-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 outline-none focus:border-[var(--border-warm)] focus:bg-black/60"
              />
              <button
                type="submit"
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[var(--lumi-gold)] hover:bg-[var(--lumi-gold-bright)] text-[var(--lumi-gold-text)] text-xs font-extrabold py-3 cursor-pointer disabled:opacity-60"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Salvar desafio
              </button>
            </form>
          )}
        </section>
      )}

      {/* Filtros */}
      <div className="flex items-center gap-2">
        {(
          [
            { id: "todos", label: `Todos (${totalCount})` },
            {
              id: "pendentes",
              label: `Pendentes (${totalCount - completedCount})`,
            },
            { id: "concluidos", label: `Concluídos (${completedCount})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-bold border transition cursor-pointer backdrop-blur-md",
              filter === item.id
                ? "bg-[var(--lumi-gold)] text-[var(--lumi-gold-text)] border-transparent"
                : "bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-soft)] hover:text-[var(--text-primary)]"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Lista de Desafios */}
      {filtered.length === 0 ? (
        <div className="rounded-[28px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] p-8 text-center shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
          <ChallengesFlagBookIcon className="w-10 h-10 text-[var(--lumi-gold)] mx-auto mb-3" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {totalCount === 0
              ? "Nenhum desafio cadastrado ainda"
              : "Nenhum desafio neste filtro"}
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-[250px] mx-auto">
            {totalCount === 0
              ? 'Toque em "Novo" acima para cadastrar ou colar de uma vez os desafios do seu diário de leitura.'
              : "Tente trocar o filtro acima."}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((challenge) => (
            <li
              key={challenge.id}
              className={cn(
                "rounded-[22px] backdrop-blur-md border p-4 shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition space-y-3",
                challenge.completed
                  ? "border-[var(--badge-read)]/35 bg-[#102019]/80"
                  : "border-[var(--border-soft)] bg-[var(--bg-surface)]"
              )}
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => handleToggleCompleted(challenge)}
                  aria-label={
                    challenge.completed
                      ? "Desmarcar desafio"
                      : "Concluir desafio"
                  }
                  className={cn(
                    "mt-0.5 w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition cursor-pointer",
                    challenge.completed
                      ? "bg-[var(--badge-read)] border-[var(--badge-read)] text-white"
                      : "border-white/25 hover:border-[var(--lumi-gold)]"
                  )}
                >
                  {challenge.completed && <Check className="w-3.5 h-3.5" />}
                </button>

                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "text-sm font-bold leading-snug",
                      challenge.completed
                        ? "text-[#6BE4AD] line-through decoration-[#6BE4AD]/50"
                        : "text-[var(--text-primary)]"
                    )}
                  >
                    {challenge.title}
                  </p>
                  {challenge.description && (
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {challenge.description}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(challenge)}
                  aria-label="Excluir desafio"
                  className="p-1.5 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--accent-coral-soft)] hover:text-[var(--accent-coral)] transition cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Vínculo com livro da estante */}
              <div className="flex items-center gap-2.5 pl-9">
                {challenge.book?.cover_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={challenge.book.cover_url}
                    alt={challenge.book.title}
                    className="w-7 h-10 rounded-md object-cover border border-white/10 shrink-0"
                  />
                ) : (
                  <span className="w-7 h-10 rounded-md bg-[var(--lumi-gold-soft)] flex items-center justify-center text-[var(--lumi-gold)] shrink-0">
                    <BookOpen className="w-3.5 h-3.5" />
                  </span>
                )}

                <select
                  aria-label="Vincular livro ao desafio"
                  value={challenge.book_id ?? ""}
                  onChange={(e) => handleLinkBook(challenge.id, e.target.value)}
                  className="flex-1 min-w-0 rounded-xl bg-black/40 border border-[var(--border-soft)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--border-warm)] truncate cursor-pointer"
                >
                  <option value="">Vincular livro da estante...</option>
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title}
                    </option>
                  ))}
                </select>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
