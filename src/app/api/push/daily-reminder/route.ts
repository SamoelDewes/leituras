import { createClient } from "@supabase/supabase-js";
import { metric } from "@vercel/functions";
import { handleSchedule } from "@vercel/schedules";
import {
  buildDailyReminderPayload,
  ensureVapidConfigured,
  sendPushNotification,
} from "@/lib/push/server";

export const runtime = "nodejs";
export const maxDuration = 60;

interface DueReminderRow {
  user_id: string;
  full_name: string | null;
  local_today: string;
  streak_days: number;
  current_book_title: string | null;
  subscription_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export const POST = handleSchedule(async (metadata) => {
  const startedAt = performance.now();

  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
    const supabaseKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
    const dispatchSecret = process.env.PUSH_DISPATCH_SECRET?.trim();

    if (!supabaseUrl || !supabaseKey || !dispatchSecret) {
      console.error("[push/daily-reminder] Missing Supabase or dispatch secret env vars");
      metric("push.daily_reminder.run", 1, { outcome: "misconfigured" });
      return;
    }

    if (!ensureVapidConfigured()) {
      console.error("[push/daily-reminder] Missing VAPID env vars");
      metric("push.daily_reminder.run", 1, { outcome: "misconfigured" });
      return;
    }

    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data, error } = await supabase.rpc("get_due_reading_reminders", {
      p_dispatch_secret: dispatchSecret,
    });

    if (error) {
      console.error("[push/daily-reminder] RPC get_due_reading_reminders failed:", error.message);
      metric("push.daily_reminder.run", 1, { outcome: "error" });
      throw new Error(error.message);
    }

    const rows = (data ?? []) as DueReminderRow[];

    if (rows.length === 0) {
      metric("push.daily_reminder.run", 1, { outcome: "empty" });
      return;
    }

    const remindedByUser = new Map<string, string>();
    const expiredEndpoints: string[] = [];
    let sentCount = 0;

    await Promise.all(
      rows.map(async (row) => {
        const payload = buildDailyReminderPayload({
          fullName: row.full_name,
          streakDays: row.streak_days,
          currentBookTitle: row.current_book_title,
        });

        const result = await sendPushNotification(
          {
            endpoint: row.endpoint,
            p256dh: row.p256dh,
            auth: row.auth,
          },
          payload
        );

        if (result.ok) {
          sentCount += 1;
          remindedByUser.set(row.user_id, row.local_today);
        } else if (result.expired) {
          expiredEndpoints.push(row.endpoint);
        } else {
          console.warn(
            `[push/daily-reminder] Failed delivery (${result.statusCode ?? "unknown"}): ${result.error}`
          );
        }
      })
    );

    const remindedUserIds = Array.from(remindedByUser.keys());
    const remindedDates = remindedUserIds.map((uid) => remindedByUser.get(uid)!);

    if (remindedUserIds.length > 0 || expiredEndpoints.length > 0) {
      const { error: completeError } = await supabase.rpc(
        "complete_reading_reminder_dispatch",
        {
          p_dispatch_secret: dispatchSecret,
          p_reminded_user_ids: remindedUserIds,
          p_reminded_dates: remindedDates,
          p_expired_endpoints: expiredEndpoints,
        }
      );

      if (completeError) {
        console.error(
          "[push/daily-reminder] RPC complete_reading_reminder_dispatch failed:",
          completeError.message
        );
      }
    }

    console.info(
      `[push/daily-reminder] execution=${metadata.executionId} due=${rows.length} sent=${sentCount} expired=${expiredEndpoints.length}`
    );

    metric("push.daily_reminder.sent_count", sentCount);
    metric("push.daily_reminder.run", 1, { outcome: "success" });
  } catch (err) {
    metric("push.daily_reminder.run", 1, { outcome: "error" });
    throw err;
  } finally {
    metric("push.daily_reminder.duration_ms", performance.now() - startedAt);
  }
});
