import { createClient } from "@/lib/supabase/server";
import { ReadingTrackerView } from "@/features/reading/ReadingTrackerView";
import type { Book, ReadingDay, ReadingSession } from "@/types/database";

interface LeituraPageProps {
  searchParams: Promise<{ aba?: string }>;
}

export default async function LeituraPage({ searchParams }: LeituraPageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [daysRes, sessionsRes, booksRes] = await Promise.all([
    supabase
      .from("reading_days")
      .select("*")
      .eq("user_id", user!.id)
      .order("reading_date", { ascending: false }),
    supabase
      .from("reading_sessions")
      .select("*, book:books(id, title, cover_url)")
      .eq("user_id", user!.id)
      .order("started_at", { ascending: false })
      .limit(100),
    supabase
      .from("books")
      .select("id, title, cover_url, status")
      .eq("user_id", user!.id)
      .order("updated_at", { ascending: false }),
  ]);

  const migrationPending = Boolean(
    daysRes.error?.code === "42P01" ||
      daysRes.error?.code === "PGRST205" ||
      sessionsRes.error?.code === "42P01" ||
      sessionsRes.error?.code === "PGRST205"
  );

  const initialTab =
    params.aba === "timer" || params.aba === "ano" || params.aba === "tudo"
      ? params.aba
      : "sequencia";

  return (
    <ReadingTrackerView
      userId={user!.id}
      initialDays={(daysRes.data as ReadingDay[] | null) ?? []}
      initialSessions={(sessionsRes.data as ReadingSession[] | null) ?? []}
      books={
        (booksRes.data as Pick<
          Book,
          "id" | "title" | "cover_url" | "status"
        >[] | null) ?? []
      }
      initialTab={initialTab}
      migrationPending={migrationPending}
    />
  );
}
