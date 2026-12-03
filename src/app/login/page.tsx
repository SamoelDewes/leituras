import { LoginForm } from "@/features/auth/LoginForm";

export default function LoginPage() {
  return (
    <main className="min-h-dvh flex flex-col items-center justify-center px-5 py-8 relative overflow-hidden">
      <div className="relative z-10 w-full max-w-sm">
        <div className="flex flex-col items-center text-center mb-7">
          <div className="relative flex items-center justify-center mb-4">
            <div
              aria-hidden="true"
              className="absolute inset-0 -m-3 rounded-[36px] bg-[radial-gradient(circle,rgba(252,230,138,0.35)_0%,transparent_72%)] blur-md"
            />
            <div className="relative w-24 h-24 rounded-[28px] bg-[#08080a] shadow-[0_16px_38px_rgba(0,0,0,0.7)] border border-white/14 flex items-center justify-center p-2 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icons/icon-512.png"
                alt="Ícone Lumi"
                className="w-full h-full object-contain contrast-125 invert mix-blend-screen"
              />
            </div>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Lumi
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Seu cantinho mágico de leituras
          </p>
        </div>

        <div className="rounded-[28px] bg-[var(--bg-surface)] backdrop-blur-xl p-6 shadow-[0_18px_46px_rgba(0,0,0,0.55)] border border-[var(--border-soft)]">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
