import { createClient } from "@/lib/supabase/server";
import { ProfileStatsView } from "@/features/profile/ProfileStatsView";
import type { Profile } from "@/types/database";

export default async function PerfilPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [
    { data: profileRow },
    { data: books },
    { data: challenges },
    { data: readingDays },
    { data: readingSessions },
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user!.id).maybeSingle(),
    supabase
      .from("books")
      .select("id, page_count, status, rating, finished_at, created_at")
      .eq("user_id", user!.id),
    supabase
      .from("challenges")
      .select("id, year, completed")
      .eq("user_id", user!.id),
    supabase
      .from("reading_days")
      .select("id, reading_date, minutes_read")
      .eq("user_id", user!.id),
    supabase
      .from("reading_sessions")
      .select("id, reading_date, duration_seconds")
      .eq("user_id", user!.id),
  ]);

  const fallbackProfile: Profile = {
    id: user!.id,
    username:
      (user?.user_metadata?.username as string | undefined) || "angedws",
    full_name:
      (user?.user_metadata?.full_name as string | undefined) ||
      "Angélica Hebertz Dewes",
    avatar_url: null,
    preferred_icon: "wand",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  return (
    <ProfileStatsView
      profile={(profileRow as Profile | null) ?? fallbackProfile}
      books={books ?? []}
      challenges={challenges ?? []}
      readingDays={readingDays ?? []}
      readingSessions={readingSessions ?? []}
    />
  );
}
