import type { ReadingDay, ReadingSession } from "@/types/database";

export const MONTH_ABBR_PT = [
  "JAN.",
  "FEV.",
  "MAR.",
  "ABR.",
  "MAI.",
  "JUN.",
  "JUL.",
  "AGO.",
  "SET.",
  "OUT.",
  "NOV.",
  "DEZ.",
] as const;

export const MONTH_SHORT_PT = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
] as const;

export const WEEKDAY_LETTERS_PT = ["D", "S", "T", "Q", "Q", "S", "S"] as const;

/**
 * Converte YYYY-MM-DD para timestamp UTC ao meio-dia (imune a horário de verão).
 */
function isoToUtcNoonMs(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function shiftDateISO(iso: string, deltaDays: number): string {
  const ms = isoToUtcNoonMs(iso) + deltaDays * 86_400_000;
  const d = new Date(ms);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function buildDateISO(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function getFirstWeekdayOfMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex, 1).getDay();
}

export function computeCurrentStreak(dateSet: Set<string>, todayISO: string): number {
  const start = dateSet.has(todayISO)
    ? todayISO
    : dateSet.has(shiftDateISO(todayISO, -1))
      ? shiftDateISO(todayISO, -1)
      : null;

  if (!start) return 0;

  let streak = 0;
  let cursor = start;
  while (dateSet.has(cursor)) {
    streak += 1;
    cursor = shiftDateISO(cursor, -1);
  }
  return streak;
}

export function computeLongestStreak(dates: Iterable<string>): number {
  const sorted = Array.from(new Set(dates)).sort();
  if (sorted.length === 0) return 0;

  let best = 1;
  let current = 1;

  for (let i = 1; i < sorted.length; i += 1) {
    const diffDays = Math.round(
      (isoToUtcNoonMs(sorted[i]) - isoToUtcNoonMs(sorted[i - 1])) / 86_400_000
    );
    if (diffDays === 1) {
      current += 1;
      if (current > best) best = current;
    } else if (diffDays > 1) {
      current = 1;
    }
  }

  return best;
}

export function computeReadingSummary(
  days: Pick<ReadingDay, "reading_date">[],
  sessions: Pick<ReadingSession, "reading_date" | "duration_seconds">[],
  year: number,
  todayISO: string
) {
  const dateSet = new Set(days.map((d) => d.reading_date.slice(0, 10)));
  const yearPrefix = `${year}-`;

  const yearDates = Array.from(dateSet).filter((d) => d.startsWith(yearPrefix));
  const monthlyCounts = Array.from({ length: 12 }, () => 0);

  for (const iso of yearDates) {
    const m = Number(iso.slice(5, 7)) - 1;
    if (m >= 0 && m < 12) monthlyCounts[m] += 1;
  }

  const yearSeconds = sessions
    .filter((s) => s.reading_date.slice(0, 10).startsWith(yearPrefix))
    .reduce((acc, s) => acc + (s.duration_seconds || 0), 0);

  const totalSeconds = sessions.reduce(
    (acc, s) => acc + (s.duration_seconds || 0),
    0
  );

  const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const daysInYear = isLeapYear ? 366 : 365;

  return {
    dateSet,
    currentStreak: computeCurrentStreak(dateSet, todayISO),
    longestStreakAll: computeLongestStreak(dateSet),
    longestStreakYear: computeLongestStreak(yearDates),
    daysReadInYear: yearDates.length,
    daysInYear,
    totalDaysAll: dateSet.size,
    monthlyCounts,
    yearSeconds,
    totalSeconds,
  };
}
