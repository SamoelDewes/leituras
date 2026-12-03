"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Sparkles } from "lucide-react";
import { LumiSplash } from "@/components/ui/LumiSplash";
import { createClient } from "@/lib/supabase/client";
import { usernameToEmail } from "@/lib/utils";

export function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!username.trim() || !password) {
      setError("Preencha seu usuário e sua senha para entrar.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const email = usernameToEmail(username);
      const { error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        setError("Usuário ou senha incorretos. Tente novamente.");
        setLoading(false);
        return;
      }

      setRedirecting(true);
      router.push("/estante");
      router.refresh();
    } catch {
      setError("Não foi possível conectar ao servidor. Verifique sua conexão.");
      setLoading(false);
    }
  }

  if (redirecting) {
    return <LumiSplash variant="fullscreen" message="Abrindo sua estante..." />;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label
          htmlFor="username"
          className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] pl-1"
        >
          Usuário
        </label>
        <input
          id="username"
          name="username"
          type="text"
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="username"
          placeholder="Seu usuário"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full rounded-2xl border border-[var(--border-soft)] bg-black/45 px-4 py-3.5 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 outline-none focus:border-[var(--border-warm)] focus:bg-black/65 focus:ring-4 focus:ring-[var(--lumi-gold-soft)] transition"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="password"
          className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] pl-1"
        >
          Senha
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Sua senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-2xl border border-[var(--border-soft)] bg-black/45 px-4 py-3.5 pr-12 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 outline-none focus:border-[var(--border-warm)] focus:bg-black/65 focus:ring-4 focus:ring-[var(--lumi-gold-soft)] transition"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
          >
            {showPassword ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-[var(--accent-coral-soft)] border border-[var(--accent-coral)]/40 px-4 py-3 text-xs font-medium text-[var(--accent-coral)]">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[var(--lumi-gold)] hover:bg-[var(--lumi-gold-bright)] active:scale-[0.99] text-[var(--lumi-gold-text)] font-extrabold py-3.5 text-sm shadow-[0_10px_28px_rgba(245,213,101,0.22)] transition disabled:opacity-60 cursor-pointer"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Entrando...
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4" />
            Entrar no Lumi
          </>
        )}
      </button>
    </form>
  );
}
