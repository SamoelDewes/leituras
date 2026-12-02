import Link from "next/link";
import {
  BarChart3,
  BookPlus,
  BookX,
  UserPlus,
  ChevronRight,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ChallengesFlagBookIcon } from "@/components/icons/LumiIcons";
import { LogoutButton } from "@/features/auth/LogoutButton";

export default async function MenuPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user!.id)
    .maybeSingle();

  const fullName =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    "Angélica Hebertz Dewes";
  const username = profile?.username || "angedws";
  const avatarUrl = profile?.avatar_url;

  return (
    <main className="px-5 pt-6 safe-top space-y-6">
      {/* Topo com avatar e nome da usuária */}
      <section className="flex flex-col items-center text-center pt-2">
        <div className="w-24 h-24 rounded-full bg-white p-1.5 shadow-[0_10px_28px_rgba(34,48,96,0.10)] border border-[var(--border-soft)] mb-3 overflow-hidden">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={fullName}
              className="w-full h-full rounded-full object-cover"
            />
          ) : (
            <div className="w-full h-full rounded-full bg-[var(--pastel-coral-soft)] flex items-center justify-center text-2xl font-bold text-[#E06E5E]">
              {fullName.slice(0, 1).toUpperCase()}
            </div>
          )}
        </div>
        <h1 className="text-lg font-bold text-[var(--text-primary)]">
          {fullName}
        </h1>
        <p className="text-xs font-medium text-[var(--text-secondary)]">
          @{username}
        </p>
      </section>

      {/* Bloco Principal — Cadastros */}
      <section className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] pl-1">
          Cadastros
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/menu/novo-livro"
            className="group rounded-[24px] bg-white border border-[var(--border-soft)] p-4 shadow-[0_6px_20px_rgba(34,48,96,0.04)] hover:border-[var(--pastel-indigo)]/50 active:scale-[0.98] transition flex flex-col gap-3"
          >
            <span className="w-11 h-11 rounded-2xl bg-[var(--pastel-indigo-soft)] text-[var(--pastel-indigo)] flex items-center justify-center">
              <BookPlus className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-[var(--text-primary)]">
                Cadastrar livro
              </p>
              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                Capa, páginas e nota
              </p>
            </div>
          </Link>

          <Link
            href="/menu/autores"
            className="group rounded-[24px] bg-white border border-[var(--border-soft)] p-4 shadow-[0_6px_20px_rgba(34,48,96,0.04)] hover:border-[var(--pastel-peach)]/70 active:scale-[0.98] transition flex flex-col gap-3"
          >
            <span className="w-11 h-11 rounded-2xl bg-[var(--pastel-peach-soft)] text-[#D68B32] flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-[var(--text-primary)]">
                Cadastrar autor
              </p>
              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                Gerenciar autores
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* Bloco Leitura e Clube */}
      <section className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] pl-1">
          Diário de Leitura
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/desafios"
            className="rounded-[24px] bg-white border border-[var(--border-soft)] p-4 shadow-[0_6px_20px_rgba(34,48,96,0.04)] hover:border-[var(--pastel-coral)]/60 active:scale-[0.98] transition flex flex-col gap-3"
          >
            <span className="w-11 h-11 rounded-2xl bg-[var(--pastel-coral-soft)] text-[#E06E5E] flex items-center justify-center">
              <ChallengesFlagBookIcon className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-[var(--text-primary)]">
                Desafios
              </p>
              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                Clube do livro
              </p>
            </div>
          </Link>

          <Link
            href="/estante?aba=abandonados"
            className="rounded-[24px] bg-white border border-[var(--border-soft)] p-4 shadow-[0_6px_20px_rgba(34,48,96,0.04)] hover:border-[#B4BACF] active:scale-[0.98] transition flex flex-col gap-3"
          >
            <span className="w-11 h-11 rounded-2xl bg-[#EEF0F7] text-[#66708E] flex items-center justify-center">
              <BookX className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-[var(--text-primary)]">
                Abandonados
              </p>
              <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                Leituras pausadas
              </p>
            </div>
          </Link>
        </div>

        <Link
          href="/perfil"
          className="flex items-center justify-between rounded-[22px] bg-white border border-[var(--border-soft)] px-4 py-3.5 shadow-[0_4px_16px_rgba(34,48,96,0.04)] hover:bg-white/80 active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-xl bg-[var(--pastel-mint-soft)] text-[var(--badge-read)] flex items-center justify-center">
              <BarChart3 className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-[var(--text-primary)]">
                Estatísticas anuais
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Livros, páginas e média de avaliações
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--text-secondary)]" />
        </Link>
      </section>

      {/* Sair */}
      <section className="pt-1">
        <LogoutButton />
      </section>
    </main>
  );
}
