import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const preferencesSchema = z.object({
  reminder_enabled: z.boolean(),
  reminder_time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Horário inválido"),
  timezone: z.string().min(2).max(100).default("America/Sao_Paulo"),
  only_if_not_read_today: z.boolean().default(true),
});

function normalizeTime(value: string): string {
  return value.length === 5 ? `${value}:00` : value;
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const [{ data: pref }, { count: deviceCount }] = await Promise.all([
    supabase
      .from("notification_preferences")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("push_subscriptions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id),
  ]);

  return NextResponse.json({
    preferences: pref ?? {
      user_id: user.id,
      reminder_enabled: true,
      reminder_time: "20:00:00",
      timezone: "America/Sao_Paulo",
      only_if_not_read_today: true,
      last_reminded_date: null,
    },
    deviceCount: deviceCount ?? 0,
  });
}

export async function PATCH(request: Request) {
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
    const parsed = preferencesSchema.safeParse(body);

    if (!parsed.success) {
      metric("push.preferences.updated", 1, { outcome: "invalid" });
      return NextResponse.json(
        { error: "Preferências inválidas. Verifique o horário escolhido." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("notification_preferences")
      .upsert(
        {
          user_id: user.id,
          reminder_enabled: parsed.data.reminder_enabled,
          reminder_time: normalizeTime(parsed.data.reminder_time),
          timezone: parsed.data.timezone,
          only_if_not_read_today: parsed.data.only_if_not_read_today,
        },
        { onConflict: "user_id" }
      )
      .select("*")
      .single();

    if (error) {
      metric("push.preferences.updated", 1, { outcome: "error" });
      return NextResponse.json(
        { error: "Não foi possível salvar suas preferências." },
        { status: 500 }
      );
    }

    metric("push.preferences.updated", 1, {
      outcome: "success",
      enabled: String(parsed.data.reminder_enabled),
    });

    return NextResponse.json({ ok: true, preferences: data });
  } catch {
    metric("push.preferences.updated", 1, { outcome: "error" });
    return NextResponse.json(
      { error: "Erro inesperado ao atualizar preferências." },
      { status: 500 }
    );
  } finally {
    metric("push.preferences.duration_ms", performance.now() - startedAt);
  }
}
