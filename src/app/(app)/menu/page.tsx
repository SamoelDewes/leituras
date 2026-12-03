import Link from "next/link";
import {
  BarChart3,
  Bell,
  BookPlus,
  BookX,
  Timer,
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

  const [{ data: profile }, { data: notifPref }, { count: pushDeviceCount }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", user!.id).maybeSingle(),
      supabase
        .from("notification_preferences")
        .select("reminder_enabled, reminder_time")
        .eq("user_id", user!.id)
        .maybeSingle(),
      supabase
        .from("push_subscriptions")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user!.id),
    ]);

  const hasPushDevices = (pushDeviceCount ?? 0) > 0;
  const reminderTimeLabel = notifPref?.reminder_time?.slice(0, 5) || "20:00";
  const notifSubtitle = hasPushDevices
    ? notifPref?.reminder_enabled === false
      ? "Aparelho conectado · lembrete pausado"
      : `Lembrete diário às ${reminderTimeLabel}`
    : "Ativar lembrete diário de leitura";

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
        <div className="w-24 h-24 rounded-full bg-[var(--bg-surface)] p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.55)] border border-white/12 mb-3 overflow-hidden">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={fullName}
              className="w-full h-full rounded-full object-cover"
            />
          ) : (
            <div className="w-full h-full rounded-full bg-[var(--lumi-gold-soft)] flex items-center justify-center text-2xl font-bold text-[var(--lumi-gold)]">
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
            className="group rounded-[24px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] p-4 shadow-[0_10px_28px_rgba(0,0,0,0.4)] hover:bg-[var(--bg-surface-elevated)] active:scale-[0.98] transition flex flex-col gap-3"
          >
            <span className="w-11 h-11 rounded-2xl bg-[var(--lumi-gold-soft)] text-[var(--lumi-gold)] flex items-center justify-center">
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
            className="group rounded-[24px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] p-4 shadow-[0_10px_28px_rgba(0,0,0,0.4)] hover:bg-[var(--bg-surface-elevated)] active:scale-[0.98] transition flex flex-col gap-3"
          >
            <span className="w-11 h-11 rounded-2xl bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] flex items-center justify-center">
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
            className="rounded-[24px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] p-4 shadow-[0_10px_28px_rgba(0,0,0,0.4)] hover:bg-[var(--bg-surface-elevated)] active:scale-[0.98] transition flex flex-col gap-3"
          >
            <span className="w-11 h-11 rounded-2xl bg-[var(--accent-coral-soft)] text-[var(--accent-coral)] flex items-center justify-center">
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
            className="rounded-[24px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] p-4 shadow-[0_10px_28px_rgba(0,0,0,0.4)] hover:bg-[var(--bg-surface-elevated)] active:scale-[0.98] transition flex flex-col gap-3"
          >
            <span className="w-11 h-11 rounded-2xl bg-white/10 text-[#C2C4CC] flex items-center justify-center">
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
          href="/leitura?aba=timer"
          className="flex items-center justify-between rounded-[22px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] px-4 py-3.5 shadow-[0_10px_28px_rgba(0,0,0,0.4)] hover:bg-[var(--bg-surface-elevated)] active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-xl bg-[var(--lumi-gold-soft)] text-[var(--lumi-gold)] flex items-center justify-center">
              <Timer className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-[var(--text-primary)]">
                Temporizador e dias lidos
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Cronômetro, calendário e sequência diária
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--text-secondary)]" />
        </Link>

        <Link
          href="/perfil"
          className="flex items-center justify-between rounded-[22px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] px-4 py-3.5 shadow-[0_10px_28px_rgba(0,0,0,0.4)] hover:bg-[var(--bg-surface-elevated)] active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-xl bg-[var(--accent-mint-soft)] text-[#5CE0A4] flex items-center justify-center">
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

        <Link
          href="/menu/notificacoes"
          className="flex items-center justify-between rounded-[22px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] px-4 py-3.5 shadow-[0_10px_28px_rgba(0,0,0,0.4)] hover:bg-[var(--bg-surface-elevated)] active:scale-[0.99] transition"
        >
          <div className="flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-xl bg-[var(--lumi-gold-soft)] text-[var(--lumi-gold)] flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-[var(--text-primary)]">
                Notificações e lembretes
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {notifSubtitle}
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
