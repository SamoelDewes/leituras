import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { createClient } from "@/lib/supabase/server";
import { sendPushNotification } from "@/lib/push/server";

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

    let targetEndpoint: string | undefined;
    try {
      const body = (await request.json()) as { endpoint?: string } | null;
      if (body && typeof body.endpoint === "string" && body.endpoint.trim()) {
        targetEndpoint = body.endpoint.trim();
      }
    } catch {
      // Corpo opcional
    }

    let query = supabase
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth")
      .eq("user_id", user.id);

    if (targetEndpoint) {
      query = query.eq("endpoint", targetEndpoint);
    }

    const { data: subscriptions, error } = await query;

    if (error) {
      metric("push.test.sent", 1, { outcome: "error" });
      return NextResponse.json(
        { error: "Erro ao consultar dispositivos registrados." },
        { status: 500 }
      );
    }

    if (!subscriptions || subscriptions.length === 0) {
      metric("push.test.sent", 1, { outcome: "no_subscription" });
      return NextResponse.json(
        { error: "Ative as notificações neste aparelho antes de testar." },
        { status: 400 }
      );
    }

    const results = await Promise.all(
      subscriptions.map(async (sub) => {
        const res = await sendPushNotification(sub, {
          title: "✨ Lumi conectado!",
          body: "Tudo pronto! Seu lembrete diário de leitura vai chegar por aqui.",
          url: "/leitura",
          tag: "lumi-test-notification",
        });
        return { sub, res };
      })
    );

    const expiredIds = results
      .filter((r) => r.res.expired)
      .map((r) => r.sub.id);

    if (expiredIds.length > 0) {
      await supabase
        .from("push_subscriptions")
        .delete()
        .eq("user_id", user.id)
        .in("id", expiredIds);
    }

    const sentCount = results.filter((r) => r.res.ok).length;

    if (sentCount === 0) {
      const firstError = results.find((r) => !r.res.ok)?.res.error;
      metric("push.test.sent", 1, { outcome: "failed" });
      return NextResponse.json(
        {
          error:
            firstError ||
            "Não foi possível entregar a notificação de teste. Tente desativar e ativar novamente.",
          expiredRemoved: expiredIds.length,
        },
        { status: 502 }
      );
    }

    metric("push.test.sent", 1, { outcome: "success" });

    return NextResponse.json({
      ok: true,
      sent: sentCount,
      expiredRemoved: expiredIds.length,
    });
  } catch {
    metric("push.test.sent", 1, { outcome: "error" });
    return NextResponse.json(
      { error: "Erro inesperado ao enviar notificação de teste." },
      { status: 500 }
    );
  } finally {
    metric("push.test.duration_ms", performance.now() - startedAt);
  }
}
