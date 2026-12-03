"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Search, X } from "lucide-react";
import { cn, formatNumberBR } from "@/lib/utils";
import { BookCard } from "@/features/books/BookCard";
import type { Book } from "@/types/database";

type ShelfTab = "todos" | "lidos" | "nao-lidos" | "abandonados";

interface BookshelfViewProps {
  initialBooks: Book[];
  initialTab?: ShelfTab;
}

const TABS: { id: ShelfTab; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "lidos", label: "Lidos" },
  { id: "nao-lidos", label: "Não lidos" },
  { id: "abandonados", label: "Abandonados" },
];

export function BookshelfView({
  initialBooks,
  initialTab = "todos",
}: BookshelfViewProps) {
  const [activeTab, setActiveTab] = useState<ShelfTab>(initialTab);
  const [search, setSearch] = useState("");

  const counts = useMemo(() => {
    const read = initialBooks.filter((b) => b.status === "read");
    const unread = initialBooks.filter(
      (b) => b.status === "unread" || b.status === "reading"
    );
    const abandoned = initialBooks.filter((b) => b.status === "abandoned");
    const totalPagesRead = read.reduce((acc, b) => acc + (b.page_count || 0), 0);

    return {
      todos: initialBooks.length,
      lidos: read.length,
      "nao-lidos": unread.length,
      abandonados: abandoned.length,
      totalPagesRead,
    };
  }, [initialBooks]);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();

    return initialBooks.filter((book) => {
      if (activeTab === "lidos" && book.status !== "read") return false;
      if (
        activeTab === "nao-lidos" &&
        book.status !== "unread" &&
        book.status !== "reading"
      )
        return false;
      if (activeTab === "abandonados" && book.status !== "abandoned")
        return false;

      if (!q) return true;
      const matchTitle = book.title.toLowerCase().includes(q);
      const matchAuthor =
        book.author?.name?.toLowerCase().includes(q) ?? false;
      return matchTitle || matchAuthor;
    });
  }, [initialBooks, activeTab, search]);

  return (
    <div className="flex flex-col flex-1">
      {/* Cabeçalho */}
      <header className="sticky top-0 z-30 bg-[#060608]/72 backdrop-blur-xl px-5 pt-4 pb-3 safe-top space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#08080a] border border-white/14 shadow-[0_4px_16px_rgba(0,0,0,0.45)] flex items-center justify-center p-1 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/icon-192.png"
                alt="Lumi"
                className="w-full h-full object-contain contrast-125 invert mix-blend-screen"
              />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)] leading-none">
                Estante
              </h1>
              <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5">
                {formatNumberBR(counts.totalPagesRead)} páginas lidas no total
              </p>
            </div>
          </div>

          <Link
            href="/menu/novo-livro"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--lumi-gold)] hover:bg-[var(--lumi-gold-bright)] text-[var(--lumi-gold-text)] text-xs font-extrabold px-3.5 py-2 shadow-[0_6px_20px_rgba(245,213,101,0.22)] active:scale-95 transition"
          >
            <Plus className="w-4 h-4" />
            Livro
          </Link>
        </div>

        {/* Barra de pesquisa */}
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 z-10 pointer-events-none" />
          <input
            type="search"
            placeholder="Pesquisar por livro ou autor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-2xl bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] pl-10 pr-9 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 shadow-[0_4px_16px_rgba(0,0,0,0.3)] outline-none focus:border-[var(--border-warm)] transition"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Limpar busca"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Abas / Filtros (incluindo Abandonados) */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const count = counts[tab.id];
            const isGoldActive =
              isActive && (tab.id === "todos" || tab.id === "nao-lidos");

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border transition cursor-pointer backdrop-blur-md",
                  isActive
                    ? tab.id === "lidos"
                      ? "bg-[var(--badge-read)] text-white border-transparent shadow-xs"
                      : tab.id === "abandonados"
                        ? "bg-[var(--badge-abandoned)] text-white border-transparent shadow-xs"
                        : "bg-[var(--lumi-gold)] text-[var(--lumi-gold-text)] border-transparent shadow-[0_4px_14px_rgba(245,213,101,0.2)]"
                    : "bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-soft)] hover:text-[var(--text-primary)]"
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "text-[10px] rounded-full px-1.5 py-0.2",
                    isGoldActive
                      ? "bg-black/15 text-[var(--lumi-gold-text)]"
                      : isActive
                        ? "bg-white/20 text-white"
                        : "bg-white/10 text-[var(--text-secondary)]"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Conteúdo */}
      <main className="px-5 pt-2 pb-6 flex-1">
        <div className="flex items-center justify-between mb-3 px-0.5">
          <p className="text-xs font-semibold text-[var(--text-secondary)]">
            {filteredBooks.length}{" "}
            {filteredBooks.length === 1
              ? "livro encontrado"
              : "livros encontrados"}
          </p>
        </div>

        {filteredBooks.length === 0 ? (
          <div className="mt-6 rounded-[28px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] p-8 text-center shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/cat-512.png"
              alt="Gatinho leitor"
              className="w-20 h-20 object-contain mx-auto mb-3 opacity-85 invert mix-blend-screen"
            />
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              {activeTab === "abandonados"
                ? "Nenhum livro abandonado"
                : search
                  ? "Nenhum livro encontrado"
                  : "Sua estante está esperando o primeiro livro"}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-[240px] mx-auto">
              {activeTab === "abandonados"
                ? "Quando você mover algum livro para Abandonados, ele aparecerá aqui."
                : search
                  ? "Tente buscar por outro título ou autor."
                  : "Cadastre seus livros com capa e número de páginas para acompanhar suas leituras."}
            </p>
            {!search && activeTab !== "abandonados" && (
              <Link
                href="/menu/novo-livro"
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[var(--lumi-gold)] hover:bg-[var(--lumi-gold-bright)] text-[var(--lumi-gold-text)] text-xs font-extrabold px-5 py-2.5 shadow-[0_6px_20px_rgba(245,213,101,0.2)]"
              >
                <Plus className="w-4 h-4" />
                Cadastrar primeiro livro
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-x-3.5 gap-y-5">
            {filteredBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
