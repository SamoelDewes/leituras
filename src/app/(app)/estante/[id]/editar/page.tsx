import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/PageHeader";
import { BookForm } from "@/features/books/BookForm";
import type { Book } from "@/types/database";

interface EditBookPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditBookPage({ params }: EditBookPageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: book }, { data: authors }] = await Promise.all([
    supabase
      .from("books")
      .select("*, author:authors(id, name)")
      .eq("id", id)
      .eq("user_id", user!.id)
      .maybeSingle(),
    supabase
      .from("authors")
      .select("*")
      .eq("user_id", user!.id)
      .order("name", { ascending: true }),
  ]);

  if (!book) {
    notFound();
  }

  return (
    <>
      <PageHeader
        title="Editar livro"
        subtitle={book.title}
        backHref={`/estante/${book.id}`}
      />
      <BookForm
        userId={user!.id}
        initialAuthors={authors ?? []}
        initialBook={book as Book}
      />
    </>
  );
}
