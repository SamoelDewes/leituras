"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Camera, Check, Loader2, Pencil, Star } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { compressImageFile } from "@/lib/image-compression";
import { formatNumberBR, formatRatingBR } from "@/lib/utils";
import type { Book, Challenge, Profile } from "@/types/database";

interface ProfileStatsViewProps {
  profile: Profile;
  books: Pick<Book, "id" | "page_count" | "status" | "rating" | "finished_at" | "created_at">[];
  challenges: Pick<Challenge, "id" | "year" | "completed">[];
}

export function ProfileStatsView({
  profile: initialProfile,
  books,
  challenges,
}: ProfileStatsViewProps) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const currentYear = new Date().getFullYear();
  const availableYears = useMemo(() => {
    const years = new Set<number>([currentYear]);
    for (const b of books) {
      if (b.status === "read") {
        const y = new Date(
          `${(b.finished_at ?? b.created_at).slice(0, 10)}T12:00:00`
        ).getFullYear();
        if (!Number.isNaN(y)) years.add(y);
      }
    }
    for (const c of challenges) {
      years.add(c.year);
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [books, challenges, currentYear]);

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(initialProfile.full_name);

  const stats = useMemo(() => {
    const readInYear = books.filter((b) => {
      if (b.status !== "read") return false;
      const dateStr = (b.finished_at ?? b.created_at).slice(0, 10);
      const y = new Date(`${dateStr}T12:00:00`).getFullYear();
      return y === selectedYear;
    });

    const booksRead = readInYear.length;
    const pagesRead = readInYear.reduce(
      (sum, b) => sum + (b.page_count || 0),
      0
    );

    const ratedBooks = readInYear.filter(
      (b) => b.rating !== null && b.rating !== undefined
    );
    const averageRating =
      ratedBooks.length > 0
        ? ratedBooks.reduce((sum, b) => sum + Number(b.rating), 0) /
          ratedBooks.length
        : null;

    const yearChallenges = challenges.filter((c) => c.year === selectedYear);
    const challengesCompleted = yearChallenges.filter((c) => c.completed).length;

    return {
      booksRead,
      pagesRead,
      averageRating,
      ratedCount: ratedBooks.length,
      challengesCompleted,
      challengesTotal: yearChallenges.length,
    };
  }, [books, challenges, selectedYear]);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const supabase = createClient();
      const compressed = await compressImageFile(file, {
        maxWidth: 400,
        maxHeight: 400,
        quality: 0.85,
      });
      const ext = compressed.type === "image/webp" ? "webp" : "jpg";
      const path = `${profile.id}/avatar-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(path, compressed, {
          contentType: compressed.type || "image/webp",
          upsert: true,
        });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("avatars")
        .getPublicUrl(path);

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: urlData.publicUrl })
        .eq("id", profile.id);

      if (updateError) throw updateError;

      setProfile((prev) => ({ ...prev, avatar_url: urlData.publicUrl }));
      router.refresh();
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleSaveName() {
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: trimmed })
      .eq("id", profile.id);

    if (!error) {
      setProfile((prev) => ({ ...prev, full_name: trimmed }));
      setEditingName(false);
      router.refresh();
    }
  }

  return (
    <div className="px-5 pt-4 pb-8 safe-top space-y-6">
      {/* Topo */}
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
          Perfil
        </h1>

        <select
          aria-label="Selecionar ano das estatísticas"
          value={selectedYear}
          onChange={(e) => setSelectedYear(Number(e.target.value))}
          className="rounded-full bg-white border border-[var(--border-soft)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] shadow-xs outline-none focus:border-[var(--pastel-indigo)] cursor-pointer"
        >
          {availableYears.map((y) => (
            <option key={y} value={y}>
              Ano {y}
            </option>
          ))}
        </select>
      </header>

      {/* Avatar + Nome (estilo referência do print 4) */}
      <section className="flex items-center gap-4">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleAvatarChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploadingAvatar}
          className="relative w-20 h-20 rounded-full bg-white p-1.5 shadow-[0_8px_24px_rgba(34,48,96,0.08)] border border-[var(--border-soft)] shrink-0 cursor-pointer group"
          aria-label="Alterar foto de perfil"
        >
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatar_url}
              alt={profile.full_name}
              className="w-full h-full rounded-full object-cover"
            />
          ) : (
            <div className="w-full h-full rounded-full bg-[var(--pastel-coral-soft)] flex items-center justify-center text-2xl font-extrabold text-[#E06E5E]">
              {profile.full_name.slice(0, 1).toUpperCase()}
            </div>
          )}
          <span className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-white border border-[var(--border-soft)] shadow-xs flex items-center justify-center text-[var(--text-primary)]">
            {uploadingAvatar ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Camera className="w-3.5 h-3.5" />
            )}
          </span>
        </button>

        <div className="min-w-0 flex-1">
          {editingName ? (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full rounded-xl bg-white border border-[var(--pastel-indigo)] px-3 py-1.5 text-sm font-bold text-[var(--text-primary)] outline-none"
              />
              <button
                type="button"
                onClick={handleSaveName}
                aria-label="Salvar nome"
                className="w-8 h-8 rounded-xl bg-[var(--badge-read)] text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Check className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <h2 className="text-lg font-extrabold text-[var(--text-primary)] leading-tight truncate">
                {profile.full_name}
              </h2>
              <button
                type="button"
                onClick={() => setEditingName(true)}
                aria-label="Editar nome"
                className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <p className="text-xs font-medium text-[var(--text-secondary)] mt-0.5">
            @{profile.username}
          </p>
        </div>
      </section>

      {/* Estatísticas em Bento Grid Pastel */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-[var(--text-primary)]">
            Estatísticas de {selectedYear}
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-3.5 items-start">
          {/* Coluna Esquerda */}
          <div className="space-y-3.5">
            {/* Card 1: Livros lidos no ano */}
            <div className="relative overflow-hidden rounded-[24px] bg-[var(--pastel-indigo)] text-white p-4 min-h-[124px] shadow-[0_10px_24px_rgba(91,103,162,0.25)]">
              <p className="text-xs font-semibold text-white/90">
                Livros lidos
              </p>
              <div className="mt-2.5 flex items-baseline gap-1.5 relative z-10">
                <span className="text-3xl font-extrabold leading-none">
                  {stats.booksRead}
                </span>
                <span className="text-xs font-medium text-white/85">
                  {stats.booksRead === 1 ? "livro" : "livros"}
                </span>
              </div>

              {/* Marca d'água de livros */}
              <svg
                viewBox="0 0 80 80"
                fill="none"
                className="pointer-events-none absolute -bottom-2 -right-2 w-20 h-20 text-white/15"
              >
                <rect
                  x="16"
                  y="14"
                  width="18"
                  height="54"
                  rx="4"
                  stroke="currentColor"
                  strokeWidth="6"
                />
                <rect
                  x="42"
                  y="18"
                  width="18"
                  height="50"
                  rx="4"
                  transform="rotate(-12 42 18)"
                  stroke="currentColor"
                  strokeWidth="6"
                />
              </svg>
            </div>

            {/* Card 2: Páginas lidas no ano */}
            <div className="relative overflow-hidden rounded-[24px] bg-[var(--pastel-peach)] text-white p-4 min-h-[212px] shadow-[0_10px_24px_rgba(244,182,109,0.32)] flex flex-col justify-between">
              <div className="relative z-10">
                <p className="text-xs font-semibold text-white/95">
                  Páginas lidas
                </p>
                <div className="mt-2.5 flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-3xl font-extrabold leading-none">
                    {formatNumberBR(stats.pagesRead)}
                  </span>
                  <span className="text-xs font-medium text-white/90">
                    {stats.pagesRead === 1 ? "página" : "páginas"}
                  </span>
                </div>
              </div>

              <p className="relative z-10 text-[11px] font-medium text-white/85">
                Soma automática dos livros lidos em {selectedYear}
              </p>

              {/* Ondas suaves de fundo (igual à referência) */}
              <svg
                viewBox="0 0 200 100"
                fill="none"
                className="pointer-events-none absolute inset-x-0 bottom-6 w-full text-white/25"
              >
                <path
                  d="M-10 45 C 30 15, 70 75, 110 45 C 150 15, 185 70, 215 40"
                  stroke="currentColor"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <path
                  d="M-10 72 C 35 42, 75 96, 118 66 C 160 36, 190 88, 215 62"
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeLinecap="round"
                  opacity="0.7"
                />
              </svg>
            </div>
          </div>

          {/* Coluna Direita */}
          <div className="space-y-3.5">
            {/* Card 3: Média das avaliações */}
            <div className="relative overflow-hidden rounded-[24px] bg-[var(--pastel-coral)] text-white p-4 min-h-[212px] shadow-[0_10px_24px_rgba(244,155,142,0.32)] flex flex-col justify-between">
              <div className="relative z-10">
                <p className="text-xs font-semibold text-white/95">
                  Média das avaliações
                </p>
                <div className="mt-2.5 flex items-center gap-1.5">
                  <span className="text-3xl font-extrabold leading-none">
                    {formatRatingBR(stats.averageRating)}
                  </span>
                  <Star className="w-5 h-5 fill-white text-white" />
                </div>
              </div>

              <p className="relative z-10 text-[11px] font-medium text-white/90">
                {stats.ratedCount > 0
                  ? `Baseada em ${stats.ratedCount} ${
                      stats.ratedCount === 1
                        ? "livro avaliado"
                        : "livros avaliados"
                    }`
                  : "Avalie seus livros lidos com estrelas"}
              </p>

              {/* Estrela marca d'água */}
              <svg
                viewBox="0 0 100 100"
                fill="none"
                className="pointer-events-none absolute -bottom-3 -right-4 w-28 h-28 text-white/20"
              >
                <path
                  d="M50 12 L61 36 L88 39 L68 57 L73 84 L50 71 L27 84 L32 57 L12 39 L39 36 Z"
                  stroke="currentColor"
                  strokeWidth="7"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* Card 4: Desafios do Clube */}
            <Link
              href="/desafios"
              className="block relative overflow-hidden rounded-[24px] bg-[var(--pastel-navy)] text-white p-4 min-h-[124px] shadow-[0_10px_24px_rgba(31,45,92,0.22)] active:scale-[0.98] transition"
            >
              <p className="text-xs font-semibold text-white/90">Desafios</p>
              <div className="mt-2.5 flex items-baseline gap-1 relative z-10">
                <span className="text-3xl font-extrabold leading-none">
                  {stats.challengesCompleted}
                </span>
                <span className="text-sm font-semibold text-white/70">
                  / {stats.challengesTotal}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-white/75 relative z-10">
                concluídos no clube
              </p>

              <svg
                viewBox="0 0 100 100"
                fill="none"
                className="pointer-events-none absolute -bottom-4 -right-3 w-24 h-24 text-white/12"
              >
                <path
                  d="M50 12 L61 36 L88 39 L68 57 L73 84 L50 71 L27 84 L32 57 L12 39 L39 36 Z"
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
