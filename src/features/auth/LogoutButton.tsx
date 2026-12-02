"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="w-full flex items-center gap-3.5 rounded-[22px] bg-white border border-[var(--border-soft)] px-5 py-4 text-left text-sm font-semibold text-[#C95246] shadow-[0_4px_16px_rgba(34,48,96,0.04)] hover:bg-[var(--pastel-coral-soft)]/50 active:scale-[0.99] transition cursor-pointer disabled:opacity-60"
    >
      <span className="w-9 h-9 rounded-xl bg-[var(--pastel-coral-soft)] flex items-center justify-center shrink-0">
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <LogOut className="w-4 h-4" />
        )}
      </span>
      <span>{loading ? "Saindo..." : "Sair do aplicativo"}</span>
    </button>
  );
}
