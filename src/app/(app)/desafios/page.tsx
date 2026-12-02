import { createClient } from "@/lib/supabase/server";
import { ChallengesView } from "@/features/challenges/ChallengesView";
import type { Challenge } from "@/types/database";

export default async function DesafiosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: challenges }, { data: books }] = await Promise.all([
    supabase
      .from("challenges")
      .select("*, book:books(id, title, cover_url)")
      .eq("user_id", user!.id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("books")
      .select("id, title, cover_url, status")
      .eq("user_id", user!.id)
      .order("title", { ascending: true }),
  ]);

  return (
    <ChallengesView
      userId={user!.id}
      initialChallenges={(challenges as Challenge[] | null) ?? []}
      books={books ?? []}
    />
  );
}
