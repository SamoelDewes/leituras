import { LoginForm } from "@/features/auth/LoginForm";

export default function LoginPage() {
  return (
    <main className="min-h-dvh flex flex-col items-center justify-center px-5 py-8 bg-[var(--bg-app)] relative overflow-hidden">
      {/* Elementos decorativos suaves em tons pastéis */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[var(--pastel-indigo-soft)] blur-3xl opacity-80" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-[var(--pastel-peach-soft)] blur-3xl opacity-90" />

      <div className="relative z-10 w-full max-w-sm">
        <div className="flex flex-col items-center text-center mb-7">
          <div className="w-24 h-24 rounded-[28px] bg-white shadow-[0_12px_32px_rgba(34,48,96,0.10)] border border-[var(--border-soft)] flex items-center justify-center p-2 mb-4 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/icon-512.png"
              alt="Ícone Lumi"
              className="w-full h-full object-contain"
            />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Lumi
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Seu cantinho mágico de leituras
          </p>
        </div>

        <div className="rounded-[28px] bg-white p-6 shadow-[0_12px_36px_rgba(34,48,96,0.06)] border border-[var(--border-soft)]">
          <LoginForm />
        </div>

        {/* Ilustração sutil do gatinho leitor no rodapé */}
        <div className="mt-7 flex flex-col items-center opacity-70">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/cat-512.png"
            alt="Gatinho leitor"
            className="w-12 h-12 object-contain mix-blend-multiply"
          />
        </div>
      </div>
    </main>
  );
}
