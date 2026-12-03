import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/layout/PageHeader";
import { PushNotificationSettings } from "@/features/notifications/PushNotificationSettings";

export default async function NotificacoesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: pref }, { count: deviceCount }] = await Promise.all([
    supabase
      .from("notification_preferences")
      .select(
        "reminder_enabled, reminder_time, timezone, only_if_not_read_today"
      )
      .eq("user_id", user!.id)
      .maybeSingle(),
    supabase
      .from("push_subscriptions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user!.id),
  ]);

  const initialPreferences = pref ?? {
    reminder_enabled: true,
    reminder_time: "20:00:00",
    timezone: "America/Sao_Paulo",
    only_if_not_read_today: true,
  };

  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() ?? "";

  return (
    <main className="flex-1">
      <PageHeader
        title="Notificações"
        subtitle="Lembrete diário de leitura"
        backHref="/menu"
      />
      <PushNotificationSettings
        initialPreferences={initialPreferences}
        initialDeviceCount={deviceCount ?? 0}
        vapidPublicKey={vapidPublicKey}
      />
    </main>
  );
}
