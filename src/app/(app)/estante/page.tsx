import { createClient } from "@/lib/supabase/server";
import { BookshelfView } from "@/features/books/BookshelfView";
import type { Book } from "@/types/database";

interface EstantePageProps {
  searchParams: Promise<{ aba?: string }>;
}

export default async function EstantePage({ searchParams }: EstantePageProps) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase
    .from("books")
    .select("*, author:authors(id, name)")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false });

  const initialTab =
    params.aba === "abandonados" ||
    params.aba === "lidos" ||
    params.aba === "nao-lidos"
      ? params.aba
      : "todos";

  return (
    <BookshelfView
      initialBooks={(data as Book[] | null) ?? []}
      initialTab={initialTab}
    />
  );
}
