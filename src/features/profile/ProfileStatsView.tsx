"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Camera,
  Check,
  ChevronRight,
  Flame,
  Loader2,
  Pencil,
  Star,
  Timer,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { compressImageFile } from "@/lib/image-compression";
import {
  formatDurationPTBR,
  formatNumberBR,
  formatRatingBR,
  getTodayISO,
} from "@/lib/utils";
import { computeReadingSummary } from "@/features/reading/reading-stats";
import type {
  Book,
  Challenge,
  Profile,
  ReadingDay,
  ReadingSession,
} from "@/types/database";

interface ProfileStatsViewProps {
  profile: Profile;
  books: Pick<Book, "id" | "page_count" | "status" | "rating" | "finished_at" | "created_at">[];
  challenges: Pick<Challenge, "id" | "year" | "completed">[];
  readingDays?: Pick<ReadingDay, "id" | "reading_date" | "minutes_read">[];
  readingSessions?: Pick<ReadingSession, "id" | "reading_date" | "duration_seconds">[];
}

export function ProfileStatsView({
  profile: initialProfile,
  books,
  challenges,
  readingDays = [],
  readingSessions = [],
}: ProfileStatsViewProps) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const todayISO = useMemo(() => getTodayISO(), []);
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
    for (const d of readingDays) {
      const y = Number(d.reading_date.slice(0, 4));
      if (!Number.isNaN(y)) years.add(y);
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [books, challenges, readingDays, currentYear]);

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

    const reading = computeReadingSummary(
      readingDays,
      readingSessions,
      selectedYear,
      todayISO
    );

    return {
      booksRead,
      pagesRead,
      averageRating,
      ratedCount: ratedBooks.length,
      challengesCompleted,
      challengesTotal: yearChallenges.length,
      daysReadInYear: reading.daysReadInYear,
      currentStreak: reading.currentStreak,
      yearSeconds: reading.yearSeconds,
    };
  }, [books, challenges, readingDays, readingSessions, selectedYear, todayISO]);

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
          className="rounded-full bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] outline-none focus:border-[var(--border-warm)] cursor-pointer"
        >
          {availableYears.map((y) => (
            <option key={y} value={y}>
              Ano {y}
            </option>
          ))}
        </select>
      </header>

      {/* Avatar + Nome */}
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
          className="relative w-20 h-20 rounded-full bg-[var(--bg-surface)] p-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.55)] border border-white/12 shrink-0 cursor-pointer group"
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
            <div className="w-full h-full rounded-full bg-[var(--lumi-gold-soft)] flex items-center justify-center text-2xl font-extrabold text-[var(--lumi-gold)]">
              {profile.full_name.slice(0, 1).toUpperCase()}
            </div>
          )}
          <span className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-[#18181D] border border-white/15 shadow-xs flex items-center justify-center text-[var(--lumi-gold)]">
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
                className="w-full rounded-xl bg-black/50 border border-[var(--border-warm)] px-3 py-1.5 text-sm font-bold text-[var(--text-primary)] outline-none"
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

      {/* Estatísticas em Bento Grid Lumi Dark */}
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
            <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#231e12]/90 to-[#141418]/90 backdrop-blur-md border border-white/10 text-[var(--text-primary)] p-4 min-h-[124px] shadow-[0_12px_28px_rgba(0,0,0,0.45)]">
              <p className="text-xs font-semibold text-[var(--lumi-gold)]">
                Livros lidos
              </p>
              <div className="mt-2.5 flex items-baseline gap-1.5 relative z-10">
                <span className="text-3xl font-extrabold leading-none">
                  {stats.booksRead}
                </span>
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  {stats.booksRead === 1 ? "livro" : "livros"}
                </span>
              </div>

              {/* Marca d'água de livros */}
              <svg
                viewBox="0 0 80 80"
                fill="none"
                className="pointer-events-none absolute -bottom-2 -right-2 w-20 h-20 text-[var(--lumi-gold)]/12"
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
            <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#281e12]/90 via-[#1b1610]/88 to-[#131317]/92 backdrop-blur-md border border-white/10 text-[var(--text-primary)] p-4 min-h-[212px] shadow-[0_12px_28px_rgba(0,0,0,0.45)] flex flex-col justify-between">
              <div className="relative z-10">
                <p className="text-xs font-semibold text-[var(--accent-amber)]">
                  Páginas lidas
                </p>
                <div className="mt-2.5 flex items-baseline gap-1.5 flex-wrap">
                  <span className="text-3xl font-extrabold leading-none">
                    {formatNumberBR(stats.pagesRead)}
                  </span>
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    {stats.pagesRead === 1 ? "página" : "páginas"}
                  </span>
                </div>
              </div>

              <p className="relative z-10 text-[11px] font-medium text-[var(--text-secondary)]">
                Soma automática dos livros lidos em {selectedYear}
              </p>

              {/* Ondas suaves de fundo */}
              <svg
                viewBox="0 0 200 100"
                fill="none"
                className="pointer-events-none absolute inset-x-0 bottom-6 w-full text-[var(--accent-amber)]/15"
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
            <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#271817]/90 via-[#1a1414]/88 to-[#131317]/92 backdrop-blur-md border border-white/10 text-[var(--text-primary)] p-4 min-h-[212px] shadow-[0_12px_28px_rgba(0,0,0,0.45)] flex flex-col justify-between">
              <div className="relative z-10">
                <p className="text-xs font-semibold text-[var(--accent-coral)]">
                  Média das avaliações
                </p>
                <div className="mt-2.5 flex items-center gap-1.5">
                  <span className="text-3xl font-extrabold leading-none">
                    {formatRatingBR(stats.averageRating)}
                  </span>
                  <Star className="w-5 h-5 fill-[var(--star-gold)] text-[var(--star-gold)]" />
                </div>
              </div>

              <p className="relative z-10 text-[11px] font-medium text-[var(--text-secondary)]">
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
                className="pointer-events-none absolute -bottom-3 -right-4 w-28 h-28 text-[var(--star-gold)]/12"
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
              className="block relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#12221b]/90 to-[#131418]/92 backdrop-blur-md border border-white/10 text-[var(--text-primary)] p-4 min-h-[124px] shadow-[0_12px_28px_rgba(0,0,0,0.45)] active:scale-[0.98] transition"
            >
              <p className="text-xs font-semibold text-[#5CE0A4]">Desafios</p>
              <div className="mt-2.5 flex items-baseline gap-1 relative z-10">
                <span className="text-3xl font-extrabold leading-none">
                  {stats.challengesCompleted}
                </span>
                <span className="text-sm font-semibold text-[var(--text-secondary)]">
                  / {stats.challengesTotal}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[var(--text-secondary)] relative z-10">
                concluídos no clube
              </p>

              <svg
                viewBox="0 0 100 100"
                fill="none"
                className="pointer-events-none absolute -bottom-4 -right-3 w-24 h-24 text-[#5CE0A4]/12"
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

        {/* Card 5: Dias lidos no ano + Sequência + Timer */}
        <Link
          href="/leitura"
          className="flex items-center justify-between gap-3 rounded-[24px] bg-gradient-to-r from-[#231e12]/90 via-[#191713]/90 to-[#141418]/92 backdrop-blur-md border border-white/10 p-4 shadow-[0_12px_28px_rgba(0,0,0,0.45)] active:scale-[0.99] transition"
        >
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-semibold text-[var(--lumi-gold)]">
              Dias lidos em {selectedYear}
            </p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold leading-none text-[var(--text-primary)] tabular-nums">
                {stats.daysReadInYear}
              </span>
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {stats.daysReadInYear === 1 ? "dia marcado" : "dias marcados"}
              </span>
            </div>
            <div className="flex items-center gap-3 pt-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-[var(--lumi-gold)]" />
                {stats.currentStreak}{" "}
                {stats.currentStreak === 1 ? "dia seguido" : "dias seguidos"}
              </span>
              {stats.yearSeconds > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Timer className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
                  {formatDurationPTBR(stats.yearSeconds)}
                </span>
              )}
            </div>
          </div>
          <span className="w-9 h-9 rounded-full bg-[var(--lumi-gold-soft)] text-[var(--lumi-gold)] flex items-center justify-center shrink-0">
            <ChevronRight className="w-4 h-4" />
          </span>
        </Link>
      </section>
    </div>
  );
}
