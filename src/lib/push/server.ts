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

export const DAILY_REMINDER_MESSAGE =
  "Juro solenemente não fazer nada de bom... além de ler hoje! ⚡📖";

export function buildDailyReminderPayload(): PushPayload {
  return {
    title: "Lumi",
    body: DAILY_REMINDER_MESSAGE,
    url: "/leitura",
    tag: "lumi-daily-reminder",
  };
}
