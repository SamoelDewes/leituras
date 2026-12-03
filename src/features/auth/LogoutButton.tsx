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
      className="w-full flex items-center gap-3.5 rounded-[22px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] px-5 py-4 text-left text-sm font-semibold text-[var(--accent-coral)] shadow-[0_8px_24px_rgba(0,0,0,0.4)] hover:bg-[var(--accent-coral-soft)] active:scale-[0.99] transition cursor-pointer disabled:opacity-60"
    >
      <span className="w-9 h-9 rounded-xl bg-[var(--accent-coral-soft)] flex items-center justify-center shrink-0">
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
