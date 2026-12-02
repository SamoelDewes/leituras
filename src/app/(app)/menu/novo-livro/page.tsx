import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/PageHeader";
import { BookForm } from "@/features/books/BookForm";

export default async function NewBookPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: authors } = await supabase
    .from("authors")
    .select("*")
    .eq("user_id", user!.id)
    .order("name", { ascending: true });

  return (
    <>
      <PageHeader
        title="Cadastrar livro"
        subtitle="Adicione à sua estante"
        backHref="/menu"
      />
      <BookForm userId={user!.id} initialAuthors={authors ?? []} />
    </>
  );
}
