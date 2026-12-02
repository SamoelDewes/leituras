import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/PageHeader";
import { BookDetailClient } from "@/features/books/BookDetailClient";
import type { Book } from "@/types/database";

interface BookDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function BookDetailPage({ params }: BookDetailPageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: book } = await supabase
    .from("books")
    .select("*, author:authors(id, name)")
    .eq("id", id)
    .eq("user_id", user!.id)
    .maybeSingle();

  if (!book) {
    notFound();
  }

  return (
    <>
      <PageHeader title="Detalhes do livro" backHref="/estante" />
      <BookDetailClient initialBook={book as Book} />
    </>
  );
}
