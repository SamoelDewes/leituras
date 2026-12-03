import { sendNotification, setVapidDetails } from "web-push";

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

export interface StoredPushSubscription {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface PushSendResult {
  ok: boolean;
  expired: boolean;
  statusCode?: number;
  error?: string;
}

let vapidConfigured = false;

export function ensureVapidConfigured(): boolean {
  if (vapidConfigured) return true;

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject =
    process.env.VAPID_SUBJECT?.trim() || "mailto:contato@lumi.app";

  if (!publicKey || !privateKey) {
    return false;
  }

  setVapidDetails(subject, publicKey, privateKey);
  vapidConfigured = true;
  return true;
}

export async function sendPushNotification(
  subscription: StoredPushSubscription,
  payload: PushPayload
): Promise<PushSendResult> {
  if (!ensureVapidConfigured()) {
    return {
      ok: false,
      expired: false,
      error: "Chaves VAPID não configuradas no servidor.",
    };
  }

  try {
    await sendNotification(
      {
        endpoint: subscription.endpoint,
        keys: {
          p256dh: subscription.p256dh,
          auth: subscription.auth,
        },
      },
      JSON.stringify({
        title: payload.title,
        body: payload.body,
        url: payload.url || "/leitura",
        tag: payload.tag || "lumi-reading-reminder",
      }),
      {
        TTL: 60 * 60 * 2, // 2 horas
        urgency: "normal",
      }
    );

    return { ok: true, expired: false };
  } catch (err) {
    const statusCode =
      typeof err === "object" &&
      err !== null &&
      "statusCode" in err &&
      typeof (err as { statusCode?: unknown }).statusCode === "number"
        ? (err as { statusCode: number }).statusCode
        : undefined;

    const expired = statusCode === 404 || statusCode === 410;
    const message =
      err instanceof Error ? err.message : "Erro ao enviar notificação push";

    return {
      ok: false,
      expired,
      statusCode,
      error: message,
    };
  }
}

export function buildDailyReminderPayload(params: {
  fullName?: string | null;
  streakDays: number;
  currentBookTitle?: string | null;
}): PushPayload {
  const firstName = params.fullName?.trim().split(/\s+/)[0] || "";
  const greeting = firstName ? `${firstName}, ` : "";
  const book = params.currentBookTitle?.trim();

  if (params.streakDays >= 2 && book) {
    return {
      title: `🔥 Sequência de ${params.streakDays} dias no Lumi`,
      body: `${greeting}que tal continuar "${book}" hoje para manter sua sequência viva?`,
      url: "/leitura",
      tag: "lumi-daily-reminder",
    };
  }

  if (params.streakDays >= 2) {
    return {
      title: `🔥 Mantenha sua sequência de ${params.streakDays} dias`,
      body: `${greeting}você ainda não registrou sua leitura de hoje no Lumi. Reserve uns minutinhos!`,
      url: "/leitura",
      tag: "lumi-daily-reminder",
    };
  }

  if (book) {
    return {
      title: "📖 Hora da leitura — Lumi",
      body: `${greeting}que tal avançar em "${book}" e marcar seu dia de leitura?`,
      url: "/leitura",
      tag: "lumi-daily-reminder",
    };
  }

  return {
    title: "✨ Lembrete de leitura — Lumi",
    body: `${greeting}você ainda não registrou sua leitura de hoje. Que tal ler algumas páginas agora?`,
    url: "/leitura",
    tag: "lumi-daily-reminder",
  };
}
