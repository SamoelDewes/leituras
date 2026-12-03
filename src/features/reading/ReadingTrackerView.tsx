"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Square,
  Timer,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  cn,
  formatClock,
  formatDurationPTBR,
  getTodayISO,
} from "@/lib/utils";
import {
  MONTH_ABBR_PT,
  MONTH_SHORT_PT,
  WEEKDAY_LETTERS_PT,
  buildDateISO,
  computeReadingSummary,
  getDaysInMonth,
  getFirstWeekdayOfMonth,
} from "@/features/reading/reading-stats";
import type { Book, ReadingDay, ReadingSession } from "@/types/database";

type ReadingTab = "sequencia" | "timer" | "ano" | "tudo";

interface TimerStorageState {
  status: "idle" | "running" | "paused";
  startedAtMs: number | null;
  accumulatedSeconds: number;
  bookId: string;
}

const TIMER_STORAGE_KEY = "lumi_reading_timer_v1";

interface ReadingTrackerViewProps {
  userId: string;
  initialDays: ReadingDay[];
  initialSessions: ReadingSession[];
  books: Pick<Book, "id" | "title" | "cover_url" | "status">[];
  initialTab?: ReadingTab;
  migrationPending?: boolean;
}

function LaurelBranch({ mirrored = false }: { mirrored?: boolean }) {
  return (
    <svg
      viewBox="0 0 48 84"
      fill="none"
      aria-hidden="true"
      className={cn(
        "w-11 h-20 text-[var(--lumi-gold)]/55 shrink-0",
        mirrored && "-scale-x-100"
      )}
    >
      <path
        d="M36 76 C 18 60, 12 36, 22 10"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.7"
      />
      <ellipse cx="18" cy="20" rx="5.5" ry="2.6" transform="rotate(-38 18 20)" fill="currentColor" />
      <ellipse cx="26" cy="22" rx="5.5" ry="2.6" transform="rotate(32 26 22)" fill="currentColor" />
      <ellipse cx="14" cy="33" rx="6" ry="2.8" transform="rotate(-30 14 33)" fill="currentColor" />
      <ellipse cx="23" cy="36" rx="5.8" ry="2.7" transform="rotate(28 23 36)" fill="currentColor" />
      <ellipse cx="15" cy="48" rx="6" ry="2.8" transform="rotate(-18 15 48)" fill="currentColor" />
      <ellipse cx="24" cy="50" rx="5.8" ry="2.7" transform="rotate(24 24 50)" fill="currentColor" />
      <ellipse cx="20" cy="62" rx="6" ry="2.8" transform="rotate(-8 20 62)" fill="currentColor" />
      <ellipse cx="29" cy="63" rx="5.6" ry="2.6" transform="rotate(20 29 63)" fill="currentColor" />
      <ellipse cx="22" cy="9" rx="4.5" ry="2.2" transform="rotate(-70 22 9)" fill="currentColor" />
    </svg>
  );
}

export function ReadingTrackerView({
  userId,
  initialDays,
  initialSessions,
  books,
  initialTab = "sequencia",
  migrationPending = false,
}: ReadingTrackerViewProps) {
  const router = useRouter();
  const todayISO = useMemo(() => getTodayISO(), []);
  const currentYear = Number(todayISO.slice(0, 4));
  const currentMonthIndex = Number(todayISO.slice(5, 7)) - 1;

  const [activeTab, setActiveTab] = useState<ReadingTab>(initialTab);
  const [days, setDays] = useState<ReadingDay[]>(initialDays);
  const [sessions, setSessions] = useState<ReadingSession[]>(initialSessions);

  // Mês exibido no calendário
  const [viewYear, setViewYear] = useState<number>(currentYear);
  const [viewMonth, setViewMonth] = useState<number>(currentMonthIndex);
  // Ano selecionado na aba "Ano"
  const [statsYear, setStatsYear] = useState<number>(currentYear);

  const [busyDate, setBusyDate] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Estado do Temporizador (persistido em localStorage para sobreviver a bloqueio de tela)
  const [timerStatus, setTimerStatus] = useState<"idle" | "running" | "paused">("idle");
  const [startedAtMs, setStartedAtMs] = useState<number | null>(null);
  const [accumulatedSeconds, setAccumulatedSeconds] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [selectedBookId, setSelectedBookId] = useState<string>(() => {
    const readingBook = books.find((b) => b.status === "reading");
    return readingBook?.id ?? "";
  });
  const [savingSession, setSavingSession] = useState(false);

  // Restaura temporizador em andamento ao abrir a página
  useEffect(() => {
    try {
      const raw = localStorage.getItem(TIMER_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as TimerStorageState;
      if (parsed.status === "running" && parsed.startedAtMs) {
        setTimerStatus("running");
        setStartedAtMs(parsed.startedAtMs);
        setAccumulatedSeconds(parsed.accumulatedSeconds || 0);
        if (parsed.bookId) setSelectedBookId(parsed.bookId);
        const live =
          (parsed.accumulatedSeconds || 0) +
          Math.floor((Date.now() - parsed.startedAtMs) / 1000);
        setElapsedSeconds(Math.max(0, live));
      } else if (parsed.status === "paused" && parsed.accumulatedSeconds > 0) {
        setTimerStatus("paused");
        setStartedAtMs(null);
        setAccumulatedSeconds(parsed.accumulatedSeconds);
        setElapsedSeconds(parsed.accumulatedSeconds);
        if (parsed.bookId) setSelectedBookId(parsed.bookId);
      }
    } catch {
      // Ignora erros de storage indisponível
    }
  }, []);

  // Persiste estado do temporizador
  useEffect(() => {
    try {
      const payload: TimerStorageState = {
        status: timerStatus,
        startedAtMs,
        accumulatedSeconds,
        bookId: selectedBookId,
      };
      if (timerStatus === "idle") {
        localStorage.removeItem(TIMER_STORAGE_KEY);
      } else {
        localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(payload));
      }
    } catch {
      // Ignora erros de storage
    }
  }, [timerStatus, startedAtMs, accumulatedSeconds, selectedBookId]);

  // Atualiza relógio a cada 250ms quando ativo
  useEffect(() => {
    if (timerStatus !== "running" || !startedAtMs) return;
    const tick = () => {
      const diff = Math.floor((Date.now() - startedAtMs) / 1000);
      setElapsedSeconds(Math.max(0, accumulatedSeconds + diff));
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [timerStatus, startedAtMs, accumulatedSeconds]);

  const summary = useMemo(
    () => computeReadingSummary(days, sessions, statsYear, todayISO),
    [days, sessions, statsYear, todayISO]
  );

  const currentYearSummary = useMemo(
    () => computeReadingSummary(days, sessions, currentYear, todayISO),
    [days, sessions, currentYear, todayISO]
  );

  const availableYears = useMemo(() => {
    const set = new Set<number>([currentYear]);
    for (const d of days) {
      const y = Number(d.reading_date.slice(0, 4));
      if (!Number.isNaN(y)) set.add(y);
    }
    return Array.from(set).sort((a, b) => b - a);
  }, [days, currentYear]);

  const orderedBooks = useMemo(() => {
    const priority: Record<string, number> = {
      reading: 0,
      unread: 1,
      read: 2,
      abandoned: 3,
    };
    return [...books].sort(
      (a, b) => (priority[a.status] ?? 9) - (priority[b.status] ?? 9)
    );
  }, [books]);

  const todayMarked = summary.dateSet.has(todayISO);

  // Dias do mês no calendário
  const calendarCells = useMemo(() => {
    const totalDays = getDaysInMonth(viewYear, viewMonth);
    const firstWeekday = getFirstWeekdayOfMonth(viewYear, viewMonth);
    const cells: ({ day: number; iso: string } | null)[] = [];

    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= totalDays; day += 1) {
      cells.push({ day, iso: buildDateISO(viewYear, viewMonth, day) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthReadCount = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-`;
    let count = 0;
    for (const iso of summary.dateSet) {
      if (iso.startsWith(prefix)) count += 1;
    }
    return count;
  }, [summary.dateSet, viewYear, viewMonth]);

  function handlePrevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function handleNextMonth() {
    if (viewYear === currentYear && viewMonth === currentMonthIndex) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  async function handleToggleDay(iso: string) {
    if (iso > todayISO || busyDate) return;
    setErrorMsg(null);
    setFeedback(null);
    setBusyDate(iso);

    const alreadyMarked = summary.dateSet.has(iso);
    const prevDays = days;

    if (alreadyMarked) {
      setDays((curr) => curr.filter((d) => d.reading_date.slice(0, 10) !== iso));
    } else {
      const optimistic: ReadingDay = {
        id: `temp-${iso}`,
        user_id: userId,
        reading_date: iso,
        minutes_read: 0,
        created_at: new Date().toISOString(),
      };
      setDays((curr) => [optimistic, ...curr]);
    }

    try {
      const supabase = createClient();
      if (alreadyMarked) {
        const { error } = await supabase
          .from("reading_days")
          .delete()
          .eq("user_id", userId)
          .eq("reading_date", iso);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("reading_days")
          .upsert(
            { user_id: userId, reading_date: iso },
            { onConflict: "user_id,reading_date" }
          )
          .select("*")
          .single();
        if (error) throw error;
        setDays((curr) => [
          data as ReadingDay,
          ...curr.filter((d) => d.reading_date.slice(0, 10) !== iso),
        ]);
      }
      router.refresh();
    } catch {
      setDays(prevDays);
      setErrorMsg(
        "Não foi possível salvar no banco. Verifique se a migration de leitura já foi executada no Supabase."
      );
    } finally {
      setBusyDate(null);
    }
  }

  // Controles do Temporizador
  function handleStartTimer() {
    setFeedback(null);
    setErrorMsg(null);
    setStartedAtMs(Date.now());
    setTimerStatus("running");
  }

  function handlePauseTimer() {
    if (timerStatus !== "running" || !startedAtMs) return;
    const total =
      accumulatedSeconds + Math.floor((Date.now() - startedAtMs) / 1000);
    setAccumulatedSeconds(total);
    setElapsedSeconds(total);
    setStartedAtMs(null);
    setTimerStatus("paused");
  }

  function handleDiscardTimer() {
    setTimerStatus("idle");
    setStartedAtMs(null);
    setAccumulatedSeconds(0);
    setElapsedSeconds(0);
    setFeedback(null);
  }

  async function handleFinishSession() {
    const finalSeconds =
      timerStatus === "running" && startedAtMs
        ? accumulatedSeconds + Math.floor((Date.now() - startedAtMs) / 1000)
        : accumulatedSeconds;

    if (finalSeconds < 5) {
      setErrorMsg("Leia por pelo menos 5 segundos para registrar a sessão.");
      return;
    }

    setSavingSession(true);
    setErrorMsg(null);
    setFeedback(null);

    const nowISO = new Date().toISOString();
    const startedISO = new Date(Date.now() - finalSeconds * 1000).toISOString();
    const sessionDate = getTodayISO();
    const addedMinutes = Math.max(1, Math.round(finalSeconds / 60));

    try {
      const supabase = createClient();

      // 1. Salva a sessão do temporizador
      const { data: sessionRow, error: sessionErr } = await supabase
        .from("reading_sessions")
        .insert({
          user_id: userId,
          book_id: selectedBookId || null,
          reading_date: sessionDate,
          duration_seconds: finalSeconds,
          started_at: startedISO,
          ended_at: nowISO,
        })
        .select("*, book:books(id, title, cover_url)")
        .single();

      if (sessionErr) throw sessionErr;

      // 2. Garante que o dia de hoje está marcado como lido no calendário
      const existingDay = days.find(
        (d) => d.reading_date.slice(0, 10) === sessionDate
      );
      const nextMinutes = (existingDay?.minutes_read ?? 0) + addedMinutes;

      const { data: dayRow, error: dayErr } = await supabase
        .from("reading_days")
        .upsert(
          {
            user_id: userId,
            reading_date: sessionDate,
            minutes_read: nextMinutes,
          },
          { onConflict: "user_id,reading_date" }
        )
        .select("*")
        .single();

      if (dayErr) throw dayErr;

      setSessions((prev) => [sessionRow as ReadingSession, ...prev]);
      setDays((prev) => [
        dayRow as ReadingDay,
        ...prev.filter((d) => d.reading_date.slice(0, 10) !== sessionDate),
      ]);

      setTimerStatus("idle");
      setStartedAtMs(null);
      setAccumulatedSeconds(0);
      setElapsedSeconds(0);
      setFeedback(
        `Sessão de ${formatDurationPTBR(finalSeconds)} salva e dia de hoje marcado no calendário!`
      );
      router.refresh();
    } catch {
      setErrorMsg(
        "Não foi possível salvar a sessão. Verifique se a migration de leitura foi executada no Supabase."
      );
    } finally {
      setSavingSession(false);
    }
  }

  async function handleDeleteSession(sessionId: string) {
    if (!window.confirm("Remover esta sessão do histórico?")) return;
    const prev = sessions;
    setSessions((curr) => curr.filter((s) => s.id !== sessionId));
    const supabase = createClient();
    const { error } = await supabase
      .from("reading_sessions")
      .delete()
      .eq("id", sessionId);
    if (error) {
      setSessions(prev);
    } else {
      router.refresh();
    }
  }

  const isViewingCurrentMonth =
    viewYear === currentYear && viewMonth === currentMonthIndex;

  // Progresso visual do anel do temporizador (completa 1 volta a cada 60 segundos)
  const ringProgress = (elapsedSeconds % 60) / 60;
  const ringCircumference = 2 * Math.PI * 104;
  const ringOffset = ringCircumference * (1 - (elapsedSeconds === 0 ? 0 : ringProgress || 1));

  return (
    <div className="px-5 pt-4 pb-8 safe-top space-y-5">
      {/* Barra segmentada superior inspirada na referência */}
      <header className="space-y-3">
        <div
          role="tablist"
          aria-label="Modos de leitura e estatísticas"
          className="grid grid-cols-4 items-center rounded-full bg-[var(--bg-surface)] backdrop-blur-xl border border-[var(--border-soft)] p-1 shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
        >
          {(
            [
              { id: "sequencia", label: "Dias", icon: Flame },
              { id: "timer", label: "Timer", icon: Timer },
              { id: "ano", label: "Ano", icon: null },
              { id: "tudo", label: "Tudo", icon: null },
            ] as const
          ).map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition cursor-pointer",
                  isActive
                    ? "bg-[var(--lumi-gold)] text-[var(--lumi-gold-text)] shadow-[0_4px_14px_rgba(245,213,101,0.22)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                )}
              >
                {Icon && <Icon className="w-3.5 h-3.5" />}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {migrationPending && (
        <div className="rounded-2xl bg-[var(--lumi-gold-soft)] border border-[var(--border-warm)] px-4 py-3 text-xs text-[var(--lumi-gold)] leading-relaxed">
          As tabelas de dias e temporizador ainda não foram criadas no Supabase.
          Execute a migration <code className="font-bold">20261202000001_reading_tracker.sql</code> para salvar seu histórico.
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl bg-[var(--accent-coral-soft)] border border-[var(--accent-coral)]/40 px-4 py-3 text-xs font-medium text-[var(--accent-coral)] text-center">
          {errorMsg}
        </div>
      )}

      {feedback && (
        <div className="rounded-2xl bg-[var(--accent-mint-soft)] border border-[var(--badge-read)]/30 px-4 py-3 text-xs font-semibold text-[#6BE4AD] text-center">
          {feedback}
        </div>
      )}

      {/* ================================================================== */}
      {/* ABA 1: SEQUÊNCIA + CALENDÁRIO INTERATIVO                           */}
      {/* ================================================================== */}
      {activeTab === "sequencia" && (
        <div className="space-y-5">
          {/* Hero com ramos de louro + número da sequência */}
          <section className="flex flex-col items-center text-center pt-2 pb-1">
            <div className="flex items-center justify-center gap-3">
              <LaurelBranch />
              <span className="text-[64px] font-extrabold leading-none tracking-tight text-[var(--text-primary)] tabular-nums min-w-[68px]">
                {currentYearSummary.currentStreak}
              </span>
              <LaurelBranch mirrored />
            </div>

            <h1 className="mt-2 text-lg font-extrabold text-[var(--text-primary)]">
              Sequência de leitura
            </h1>
            <p className="mt-1 text-xs text-[var(--text-secondary)] max-w-[260px]">
              {currentYearSummary.currentStreak === 0
                ? "Marque o dia de hoje ou inicie o temporizador para começar uma sequência."
                : currentYearSummary.currentStreak === 1
                  ? "Você leu 1 dia seguido! Continue amanhã para crescer sua sequência."
                  : `Incrível! Você está há ${currentYearSummary.currentStreak} dias seguidos lendo.`}
            </p>

            {/* Resumo rápido do total no ano */}
            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] px-3.5 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
              <CalendarDays className="w-3.5 h-3.5 text-[var(--lumi-gold)]" />
              <span>
                <strong className="text-[var(--text-primary)]">
                  {currentYearSummary.daysReadInYear}
                </strong>{" "}
                {currentYearSummary.daysReadInYear === 1
                  ? `dia lido em ${currentYear}`
                  : `dias lidos em ${currentYear}`}
              </span>
            </div>

            {/* Botão rápido de 1 toque para marcar hoje */}
            <div className="mt-4 flex items-center gap-2.5 w-full max-w-xs">
              <button
                type="button"
                disabled={busyDate === todayISO}
                onClick={() => handleToggleDay(todayISO)}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 rounded-2xl py-3 px-4 text-xs font-extrabold transition cursor-pointer active:scale-[0.98] disabled:opacity-60",
                  todayMarked
                    ? "bg-[var(--accent-mint-soft)] border border-[var(--badge-read)]/40 text-[#6BE4AD]"
                    : "bg-[var(--lumi-gold)] hover:bg-[var(--lumi-gold-bright)] text-[var(--lumi-gold-text)] shadow-[0_8px_24px_rgba(245,213,101,0.22)]"
                )}
              >
                <Check className="w-4 h-4" />
                {todayMarked ? "Hoje marcado como lido" : "Marcar hoje como lido"}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("timer")}
                aria-label="Abrir temporizador de leitura"
                className="w-11 h-11 rounded-2xl bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] flex items-center justify-center text-[var(--lumi-gold)] hover:bg-white/10 transition cursor-pointer shrink-0"
              >
                <Timer className="w-4 h-4" />
              </button>
            </div>
          </section>

          {/* Calendário mensal interativo (estilo referência) */}
          <section className="rounded-[28px] bg-[var(--bg-surface)] backdrop-blur-xl border border-[var(--border-soft)] p-5 shadow-[0_14px_36px_rgba(0,0,0,0.45)] space-y-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Mês anterior"
                className="w-8 h-8 rounded-full bg-white/[0.05] border border-white/10 flex items-center justify-center text-[var(--text-primary)] hover:bg-white/10 transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="text-center">
                <p className="text-xs font-extrabold tracking-widest uppercase text-[var(--text-primary)]">
                  {MONTH_ABBR_PT[viewMonth]} {viewYear}
                </p>
                <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                  {monthReadCount}{" "}
                  {monthReadCount === 1 ? "dia marcado" : "dias marcados"}
                </p>
              </div>

              <button
                type="button"
                onClick={handleNextMonth}
                disabled={isViewingCurrentMonth}
                aria-label="Próximo mês"
                className="w-8 h-8 rounded-full bg-white/[0.05] border border-white/10 flex items-center justify-center text-[var(--text-primary)] hover:bg-white/10 transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Dias da semana */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEKDAY_LETTERS_PT.map((letter, idx) => (
                <span
                  key={`${letter}-${idx}`}
                  className="text-[10px] font-bold uppercase text-[var(--text-secondary)]/80 py-1"
                >
                  {letter}
                </span>
              ))}
            </div>

            {/* Grade de dias */}
            <div className="grid grid-cols-7 gap-y-2.5 gap-x-1 place-items-center">
              {calendarCells.map((cell, idx) => {
                if (!cell) {
                  return <span key={`empty-${idx}`} className="w-9 h-9" />;
                }

                const isMarked = summary.dateSet.has(cell.iso);
                const isToday = cell.iso === todayISO;
                const isFuture = cell.iso > todayISO;

                return (
                  <div
                    key={cell.iso}
                    className="flex flex-col items-center gap-1"
                  >
                    <button
                      type="button"
                      disabled={isFuture || busyDate === cell.iso}
                      onClick={() => handleToggleDay(cell.iso)}
                      aria-pressed={isMarked}
                      aria-label={`Dia ${cell.day} — ${isMarked ? "marcado como lido" : "não marcado"}`}
                      className={cn(
                        "w-9 h-9 rounded-full text-xs font-bold flex items-center justify-center transition cursor-pointer active:scale-90",
                        isMarked
                          ? "bg-[var(--lumi-gold)] text-[var(--lumi-gold-text)] font-extrabold shadow-[0_0_18px_rgba(245,213,101,0.38)]"
                          : isToday
                            ? "bg-white/[0.08] border border-[var(--border-warm)] text-[var(--text-primary)]"
                            : isFuture
                              ? "bg-transparent border border-white/[0.05] text-[var(--text-secondary)]/30 cursor-not-allowed"
                              : "bg-white/[0.03] border border-white/10 text-[var(--text-secondary)] hover:border-white/25 hover:text-[var(--text-primary)]"
                      )}
                    >
                      {cell.day}
                    </button>
                    <span
                      className={cn(
                        "w-1.5 h-1.5 rounded-full transition",
                        isToday ? "bg-[var(--lumi-gold)]" : "bg-transparent"
                      )}
                    />
                  </div>
                );
              })}
            </div>

            <p className="text-[11px] text-center text-[var(--text-secondary)] pt-1">
              Toque em qualquer dia para marcar ou desmarcar sua leitura.
            </p>
          </section>
        </div>
      )}

      {/* ================================================================== */}
      {/* ABA 2: TEMPORIZADOR DE LEITURA                                     */}
      {/* ================================================================== */}
      {activeTab === "timer" && (
        <div className="space-y-5">
          {/* Seleção opcional do livro */}
          <section className="rounded-[24px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] p-4 space-y-2">
            <label
              htmlFor="timer-book-select"
              className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] pl-0.5"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--lumi-gold)]" />
              O que você está lendo agora?
            </label>
            <select
              id="timer-book-select"
              value={selectedBookId}
              onChange={(e) => setSelectedBookId(e.target.value)}
              className="w-full rounded-2xl bg-black/45 border border-[var(--border-soft)] px-3.5 py-2.5 text-sm font-semibold text-[var(--text-primary)] outline-none focus:border-[var(--border-warm)] cursor-pointer"
            >
              <option value="">Leitura livre (sem livro selecionado)</option>
              {orderedBooks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          </section>

          {/* Cronômetro circular luminoso */}
          <section className="rounded-[30px] bg-[var(--bg-surface)] backdrop-blur-xl border border-[var(--border-soft)] px-5 py-7 shadow-[0_16px_42px_rgba(0,0,0,0.5)] flex flex-col items-center text-center space-y-6">
            <div className="relative w-60 h-60 flex items-center justify-center">
              {/* Brilho dourado suave atrás do anel quando rodando */}
              <div
                aria-hidden="true"
                className={cn(
                  "absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(245,213,101,0.22)_0%,transparent_70%)] blur-xl transition-opacity duration-500",
                  timerStatus === "running" ? "opacity-100" : "opacity-35"
                )}
              />

              <svg
                viewBox="0 0 240 240"
                className="w-full h-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="120"
                  cy="120"
                  r="104"
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="8"
                />
                <circle
                  cx="120"
                  cy="120"
                  r="104"
                  fill="none"
                  stroke="var(--lumi-gold)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-[stroke-dashoffset] duration-300"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[var(--lumi-gold)]/90">
                  {timerStatus === "running"
                    ? "Lendo agora"
                    : timerStatus === "paused"
                      ? "Em pausa"
                      : "Pronto para ler"}
                </span>
                <span className="mt-1 text-5xl font-extrabold tracking-tight text-[var(--text-primary)] tabular-nums">
                  {formatClock(elapsedSeconds)}
                </span>
                <span className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
                  {elapsedSeconds >= 60
                    ? formatDurationPTBR(elapsedSeconds)
                    : "Tempo de leitura"}
                </span>
              </div>
            </div>

            {/* Botões de controle */}
            <div className="w-full flex flex-col gap-2.5">
              {timerStatus === "idle" && (
                <button
                  type="button"
                  onClick={handleStartTimer}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[var(--lumi-gold)] hover:bg-[var(--lumi-gold-bright)] text-[var(--lumi-gold-text)] font-extrabold py-3.5 text-sm shadow-[0_10px_28px_rgba(245,213,101,0.24)] active:scale-[0.98] transition cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Iniciar leitura
                </button>
              )}

              {timerStatus === "running" && (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handlePauseTimer}
                    className="flex items-center justify-center gap-2 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/12 text-[var(--text-primary)] font-bold py-3.5 text-sm active:scale-[0.98] transition cursor-pointer"
                  >
                    <Pause className="w-4 h-4" />
                    Pausar
                  </button>
                  <button
                    type="button"
                    disabled={savingSession}
                    onClick={handleFinishSession}
                    className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--badge-read)] hover:bg-[#27A36E] text-white font-extrabold py-3.5 text-sm shadow-[0_8px_22px_rgba(47,184,125,0.28)] active:scale-[0.98] transition cursor-pointer disabled:opacity-60"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    {savingSession ? "Salvando..." : "Concluir"}
                  </button>
                </div>
              )}

              {timerStatus === "paused" && (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleStartTimer}
                      className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--lumi-gold)] hover:bg-[var(--lumi-gold-bright)] text-[var(--lumi-gold-text)] font-extrabold py-3.5 text-sm active:scale-[0.98] transition cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      Continuar
                    </button>
                    <button
                      type="button"
                      disabled={savingSession}
                      onClick={handleFinishSession}
                      className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--badge-read)] hover:bg-[#27A36E] text-white font-extrabold py-3.5 text-sm active:scale-[0.98] transition cursor-pointer disabled:opacity-60"
                    >
                      <Check className="w-4 h-4" />
                      {savingSession ? "Salvando..." : "Salvar"}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleDiscardTimer}
                    className="w-full flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-coral)] transition cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Descartar sessão
                  </button>
                </>
              )}
            </div>

            <p className="text-[11px] text-[var(--text-secondary)] max-w-[260px]">
              Ao concluir uma sessão, o tempo fica registrado e o dia de hoje é
              marcado automaticamente no seu calendário.
            </p>
          </section>

          {/* Histórico de sessões recentes */}
          <section className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Sessões recentes ({sessions.length})
              </h2>
              {summary.totalSeconds > 0 && (
                <span className="text-xs font-bold text-[var(--lumi-gold)]">
                  Total: {formatDurationPTBR(summary.totalSeconds)}
                </span>
              )}
            </div>

            {sessions.length === 0 ? (
              <div className="rounded-[24px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] p-6 text-center">
                <Timer className="w-7 h-7 text-[var(--lumi-gold)]/75 mx-auto mb-2" />
                <p className="text-sm font-bold text-[var(--text-primary)]">
                  Nenhuma sessão cronometrada ainda
                </p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Dê play acima quando começar a ler para acompanhar seu ritmo!
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {sessions.slice(0, 15).map((s) => (
                  <li
                    key={s.id}
                    className="rounded-[20px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-[var(--lumi-gold-soft)] text-[var(--lumi-gold)] flex items-center justify-center shrink-0">
                        <Timer className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[var(--text-primary)] truncate">
                          {s.book?.title || "Leitura livre"}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {new Date(
                            `${s.reading_date.slice(0, 10)}T12:00:00`
                          ).toLocaleDateString("pt-BR")}{" "}
                          ·{" "}
                          <span className="text-[var(--lumi-gold)] font-bold">
                            {formatDurationPTBR(s.duration_seconds)}
                          </span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteSession(s.id)}
                      aria-label="Excluir sessão"
                      className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--accent-coral-soft)] hover:text-[var(--accent-coral)] transition cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* ================================================================== */}
      {/* ABA 3: RESUMO ANUAL ("quantos dias no ano que eu li")              */}
      {/* ================================================================== */}
      {activeTab === "ano" && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-extrabold text-[var(--text-primary)]">
              Dias lidos no ano
            </h1>
            <select
              aria-label="Selecionar ano"
              value={statsYear}
              onChange={(e) => setStatsYear(Number(e.target.value))}
              className="rounded-full bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] outline-none cursor-pointer"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {/* Card destaque anual */}
          <section className="rounded-[28px] bg-gradient-to-br from-[#231e12]/95 via-[#181612]/90 to-[#141418]/95 backdrop-blur-xl border border-white/12 p-5 shadow-[0_16px_38px_rgba(0,0,0,0.5)] space-y-4">
            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[var(--lumi-gold)]">
                  Total em {statsYear}
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold text-[var(--text-primary)] tabular-nums">
                    {summary.daysReadInYear}
                  </span>
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    de {summary.daysInYear} dias
                  </span>
                </div>
              </div>
              <span className="rounded-2xl bg-[var(--lumi-gold-soft)] text-[var(--lumi-gold)] px-3 py-1.5 text-sm font-extrabold tabular-nums">
                {Math.round((summary.daysReadInYear / summary.daysInYear) * 100)}%
              </span>
            </div>

            <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[var(--accent-amber)] to-[var(--lumi-gold)] transition-all duration-500"
                style={{
                  width: `${Math.min(
                    100,
                    Math.round((summary.daysReadInYear / summary.daysInYear) * 100)
                  )}%`,
                }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-2xl bg-black/35 border border-white/[0.07] p-3">
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Maior sequência
                </p>
                <p className="text-lg font-extrabold text-[var(--text-primary)] mt-0.5 tabular-nums">
                  {summary.longestStreakYear}{" "}
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    {summary.longestStreakYear === 1 ? "dia" : "dias"}
                  </span>
                </p>
              </div>
              <div className="rounded-2xl bg-black/35 border border-white/[0.07] p-3">
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Tempo no timer
                </p>
                <p className="text-lg font-extrabold text-[var(--text-primary)] mt-0.5 tabular-nums">
                  {summary.yearSeconds > 0
                    ? formatDurationPTBR(summary.yearSeconds)
                    : "0 min"}
                </p>
              </div>
            </div>
          </section>

          {/* Breakdown mês a mês */}
          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] pl-1">
              Mês a mês em {statsYear}
            </h2>
            <div className="grid grid-cols-3 gap-2.5">
              {MONTH_SHORT_PT.map((label, monthIdx) => {
                const count = summary.monthlyCounts[monthIdx] ?? 0;
                const daysInM = getDaysInMonth(statsYear, monthIdx);
                const pct = Math.round((count / daysInM) * 100);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      setViewYear(statsYear);
                      setViewMonth(monthIdx);
                      setActiveTab("sequencia");
                    }}
                    className="rounded-2xl bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] p-3 text-left hover:bg-[var(--bg-surface-elevated)] transition cursor-pointer space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[var(--text-secondary)]">
                        {label}
                      </span>
                      <span className="text-xs font-extrabold text-[var(--text-primary)] tabular-nums">
                        {count}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--lumi-gold)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ================================================================== */}
      {/* ABA 4: RESUMO GERAL (TUDO)                                         */}
      {/* ================================================================== */}
      {activeTab === "tudo" && (
        <div className="space-y-4">
          <h1 className="text-lg font-extrabold text-[var(--text-primary)]">
            Histórico completo
          </h1>

          <div className="grid grid-cols-2 gap-3.5">
            <div className="rounded-[24px] bg-gradient-to-br from-[#231e12]/90 to-[#141418]/90 backdrop-blur-md border border-white/10 p-4 space-y-1">
              <p className="text-xs font-semibold text-[var(--lumi-gold)]">
                Total de dias lidos
              </p>
              <p className="text-3xl font-extrabold text-[var(--text-primary)] tabular-nums">
                {summary.totalDaysAll}
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                desde o início no Lumi
              </p>
            </div>

            <div className="rounded-[24px] bg-gradient-to-br from-[#281e12]/90 to-[#141418]/90 backdrop-blur-md border border-white/10 p-4 space-y-1">
              <p className="text-xs font-semibold text-[var(--accent-amber)]">
                Recorde de sequência
              </p>
              <p className="text-3xl font-extrabold text-[var(--text-primary)] tabular-nums">
                {summary.longestStreakAll}
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {summary.longestStreakAll === 1 ? "dia seguido" : "dias seguidos"}
              </p>
            </div>

            <div className="rounded-[24px] bg-gradient-to-br from-[#12221b]/90 to-[#141418]/90 backdrop-blur-md border border-white/10 p-4 space-y-1">
              <p className="text-xs font-semibold text-[#5CE0A4]">
                Tempo cronometrado
              </p>
              <p className="text-2xl font-extrabold text-[var(--text-primary)] tabular-nums pt-0.5">
                {summary.totalSeconds > 0
                  ? formatDurationPTBR(summary.totalSeconds)
                  : "0 min"}
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                no temporizador
              </p>
            </div>

            <div className="rounded-[24px] bg-gradient-to-br from-[#271817]/90 to-[#141418]/90 backdrop-blur-md border border-white/10 p-4 space-y-1">
              <p className="text-xs font-semibold text-[var(--accent-coral)]">
                Sessões salvas
              </p>
              <p className="text-3xl font-extrabold text-[var(--text-primary)] tabular-nums">
                {sessions.length}
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                leituras cronometradas
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab("timer")}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[var(--lumi-gold)] hover:bg-[var(--lumi-gold-bright)] text-[var(--lumi-gold-text)] font-extrabold py-3.5 text-sm shadow-[0_8px_24px_rgba(245,213,101,0.22)] transition cursor-pointer"
          >
            <Timer className="w-4 h-4" />
            Abrir temporizador de leitura
          </button>
        </div>
      )}
    </div>
  );
}
