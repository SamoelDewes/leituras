import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const subscribeSchema = z.object({
  endpoint: z.string().url().max(2048),
  keys: z.object({
    p256dh: z.string().min(10).max(512),
    auth: z.string().min(6).max(512),
  }),
  timezone: z.string().min(2).max(100).optional(),
});

const unsubscribeSchema = z.object({
  endpoint: z.string().url().max(2048),
});

export async function POST(request: Request) {
  const startedAt = performance.now();

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = subscribeSchema.safeParse(body);

    if (!parsed.success) {
      metric("push.subscription.saved", 1, { outcome: "invalid" });
      return NextResponse.json(
        { error: "Dados de assinatura push inválidos." },
        { status: 400 }
      );
    }

    const userAgent = request.headers.get("user-agent")?.slice(0, 250) ?? null;

    const { error: subError } = await supabase
      .from("push_subscriptions")
      .upsert(
        {
          user_id: user.id,
          endpoint: parsed.data.endpoint,
          p256dh: parsed.data.keys.p256dh,
          auth: parsed.data.keys.auth,
          user_agent: userAgent,
        },
        { onConflict: "user_id,endpoint" }
      );

    if (subError) {
      metric("push.subscription.saved", 1, { outcome: "error" });
      return NextResponse.json(
        { error: "Não foi possível salvar a assinatura deste aparelho." },
        { status: 500 }
      );
    }

    // Garante registro padrão de preferências (20h Brasília, só se não leu hoje)
    const { data: existingPref } = await supabase
      .from("notification_preferences")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!existingPref) {
      await supabase.from("notification_preferences").insert({
        user_id: user.id,
        reminder_enabled: true,
        reminder_time: "20:00:00",
        timezone: parsed.data.timezone || "America/Sao_Paulo",
        only_if_not_read_today: true,
      });
    }

    const { count } = await supabase
      .from("push_subscriptions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);

    metric("push.subscription.saved", 1, { outcome: "success" });

    return NextResponse.json({
      ok: true,
      deviceCount: count ?? 1,
    });
  } catch {
    metric("push.subscription.saved", 1, { outcome: "error" });
    return NextResponse.json(
      { error: "Erro inesperado ao registrar notificações." },
      { status: 500 }
    );
  } finally {
    metric("push.subscription.duration_ms", performance.now() - startedAt);
  }
}

export async function DELETE(request: Request) {
  const startedAt = performance.now();

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = unsubscribeSchema.safeParse(body);

    if (!parsed.success) {
      metric("push.subscription.removed", 1, { outcome: "invalid" });
      return NextResponse.json(
        { error: "Endpoint inválido." },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("push_subscriptions")
      .delete()
      .eq("user_id", user.id)
      .eq("endpoint", parsed.data.endpoint);

    if (error) {
      metric("push.subscription.removed", 1, { outcome: "error" });
      return NextResponse.json(
        { error: "Não foi possível remover a assinatura deste aparelho." },
        { status: 500 }
      );
    }

    const { count } = await supabase
      .from("push_subscriptions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);

    metric("push.subscription.removed", 1, { outcome: "success" });

    return NextResponse.json({
      ok: true,
      deviceCount: count ?? 0,
    });
  } catch {
    metric("push.subscription.removed", 1, { outcome: "error" });
    return NextResponse.json(
      { error: "Erro inesperado ao desativar notificações." },
      { status: 500 }
    );
  } finally {
    metric("push.subscription.duration_ms", performance.now() - startedAt);
  }
}
