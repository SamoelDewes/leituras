"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Author } from "@/types/database";

interface AuthorWithCount extends Author {
  bookCount: number;
}

interface AuthorsManagerProps {
  initialAuthors: AuthorWithCount[];
  userId: string;
}

export function AuthorsManager({
  initialAuthors,
  userId,
}: AuthorsManagerProps) {
  const router = useRouter();
  const [authors, setAuthors] = useState<AuthorWithCount[]>(initialAuthors);
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingNotes, setEditingNotes] = useState("");

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmed = name.trim();
    if (!trimmed) {
      setError("Informe o nome do(a) autor(a).");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { data, error: insertError } = await supabase
        .from("authors")
        .insert({
          user_id: userId,
          name: trimmed,
          notes: notes.trim() || null,
        })
        .select("*")
        .single();

      if (insertError) throw insertError;

      setAuthors((prev) =>
        [{ ...data, bookCount: 0 }, ...prev].sort((a, b) =>
          a.name.localeCompare(b.name, "pt-BR")
        )
      );
      setName("");
      setNotes("");
      setSuccess(`Autor(a) "${trimmed}" cadastrado(a)!`);
      router.refresh();
    } catch {
      setError("Não foi possível cadastrar o autor. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdate(id: string) {
    const trimmed = editingName.trim();
    if (!trimmed) return;

    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("authors")
      .update({
        name: trimmed,
        notes: editingNotes.trim() || null,
      })
      .eq("id", id);

    if (!updateError) {
      setAuthors((prev) =>
        prev
          .map((a) =>
            a.id === id
              ? { ...a, name: trimmed, notes: editingNotes.trim() || null }
              : a
          )
          .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
      );
      setEditingId(null);
      router.refresh();
    }
  }

  async function handleDelete(author: AuthorWithCount) {
    const confirmMsg =
      author.bookCount > 0
        ? `Excluir "${author.name}"? Os ${author.bookCount} livro(s) vinculados continuarão na estante sem autor.`
        : `Excluir "${author.name}"?`;

    if (!window.confirm(confirmMsg)) return;

    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("authors")
      .delete()
      .eq("id", author.id);

    if (!deleteError) {
      setAuthors((prev) => prev.filter((a) => a.id !== author.id));
      router.refresh();
    }
  }

  const filtered = authors.filter((a) =>
    a.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="px-5 pb-6 space-y-5">
      {/* Formulário de cadastro */}
      <form
        onSubmit={handleCreate}
        className="rounded-[26px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] p-5 shadow-[0_12px_32px_rgba(0,0,0,0.4)] space-y-4"
      >
        <div className="space-y-1.5">
          <label
            htmlFor="author-name"
            className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] pl-1"
          >
            Nome do(a) autor(a) *
          </label>
          <input
            id="author-name"
            type="text"
            placeholder="Ex.: Stephen King, Taylor Jenkins Reid..."
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-2xl border border-[var(--border-soft)] bg-black/40 px-4 py-3 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 outline-none focus:border-[var(--border-warm)] focus:bg-black/60 transition"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="author-notes"
            className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] pl-1"
          >
            Observações (opcional)
          </label>
          <input
            id="author-notes"
            type="text"
            placeholder="Nacionalidade, gênero favorito..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-2xl border border-[var(--border-soft)] bg-black/40 px-4 py-3 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 outline-none focus:border-[var(--border-warm)] focus:bg-black/60 transition"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-[var(--accent-coral-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--accent-coral)]">
            {error}
          </p>
        )}
        {success && (
          <p className="rounded-xl bg-[var(--accent-mint-soft)] px-3.5 py-2.5 text-xs font-medium text-[#6BE4AD]">
            {success}
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[var(--lumi-gold)] hover:bg-[var(--lumi-gold-bright)] text-[var(--lumi-gold-text)] text-sm font-extrabold py-3.5 shadow-[0_8px_22px_rgba(245,213,101,0.2)] transition cursor-pointer disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Plus className="w-4 h-4" />
          )}
          Cadastrar autor
        </button>
      </form>

      {/* Lista de autores */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Autores cadastrados ({authors.length})
          </h2>
        </div>

        {authors.length > 3 && (
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-4 top-1/2 -translate-y-1/2 z-10 pointer-events-none" />
            <input
              type="search"
              placeholder="Buscar autor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-2xl bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] pl-10 pr-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/65 outline-none focus:border-[var(--border-warm)]"
            />
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="rounded-[24px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] p-8 text-center">
            <UserRound className="w-8 h-8 text-[var(--lumi-gold)] mx-auto mb-2" />
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {authors.length === 0
                ? "Nenhum autor cadastrado ainda"
                : "Nenhum autor encontrado"}
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Cadastre seus autores favoritos acima para vincular aos livros.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {filtered.map((author) => {
              const isEditing = editingId === author.id;

              return (
                <li
                  key={author.id}
                  className="rounded-[22px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] px-4 py-3.5 shadow-[0_6px_18px_rgba(0,0,0,0.3)]"
                >
                  {isEditing ? (
                    <div className="space-y-2.5">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="w-full rounded-xl bg-black/45 border border-[var(--border-soft)] px-3 py-2 text-sm font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--border-warm)]"
                      />
                      <input
                        type="text"
                        value={editingNotes}
                        placeholder="Observações (opcional)"
                        onChange={(e) => setEditingNotes(e.target.value)}
                        className="w-full rounded-xl bg-black/45 border border-[var(--border-soft)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 outline-none focus:border-[var(--border-warm)]"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdate(author.id)}
                          className="rounded-xl bg-[var(--badge-read)] px-3 py-1.5 text-xs font-semibold text-white flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Salvar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                          {author.name}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] truncate">
                          {author.bookCount}{" "}
                          {author.bookCount === 1 ? "livro" : "livros"}
                          {author.notes ? ` · ${author.notes}` : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(author.id);
                            setEditingName(author.name);
                            setEditingNotes(author.notes || "");
                          }}
                          aria-label={`Editar ${author.name}`}
                          className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--lumi-gold-soft)] hover:text-[var(--lumi-gold)] transition cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(author)}
                          aria-label={`Excluir ${author.name}`}
                          className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--accent-coral-soft)] hover:text-[var(--accent-coral)] transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
