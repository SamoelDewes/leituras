import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/PageHeader";
import { AuthorsManager } from "@/features/authors/AuthorsManager";

export default async function AuthorsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: authors }, { data: books }] = await Promise.all([
    supabase
      .from("authors")
      .select("*")
      .eq("user_id", user!.id)
      .order("name", { ascending: true }),
    supabase.from("books").select("author_id").eq("user_id", user!.id),
  ]);

  const counts = new Map<string, number>();
  for (const b of books ?? []) {
    if (b.author_id) {
      counts.set(b.author_id, (counts.get(b.author_id) ?? 0) + 1);
    }
  }

  const authorsWithCounts = (authors ?? []).map((a) => ({
    ...a,
    bookCount: counts.get(a.id) ?? 0,
  }));

  return (
    <>
      <PageHeader
        title="Cadastrar autor"
        subtitle="Autores dos seus livros"
        backHref="/menu"
      />
      <AuthorsManager initialAuthors={authorsWithCounts} userId={user!.id} />
    </>
  );
}
