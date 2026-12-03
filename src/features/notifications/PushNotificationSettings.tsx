"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Bell,
  BellOff,
  BellRing,
  Check,
  Clock,
  Loader2,
  PlusSquare,
  Send,
  Share,
  Smartphone,
  Sparkles,
} from "lucide-react";
import {
  detectPushEnvironment,
  registerLumiServiceWorker,
  urlBase64ToUint8Array,
  type PushEnvironmentInfo,
} from "@/lib/push/client";
import { cn } from "@/lib/utils";
import type { NotificationPreferences } from "@/types/database";

const QUICK_TIMES = ["19:00", "20:00", "21:00", "22:00"] as const;

interface PushNotificationSettingsProps {
  initialPreferences: Pick<
    NotificationPreferences,
    "reminder_enabled" | "reminder_time" | "timezone" | "only_if_not_read_today"
  >;
  initialDeviceCount: number;
  vapidPublicKey: string;
}

function formatTimeInput(dbTime: string): string {
  if (!dbTime) return "20:00";
  return dbTime.slice(0, 5);
}

function formatTimezoneLabel(tz: string): string {
  if (tz === "America/Sao_Paulo") return "Horário de Brasília (America/Sao_Paulo)";
  return tz;
}

export function PushNotificationSettings({
  initialPreferences,
  initialDeviceCount,
  vapidPublicKey,
}: PushNotificationSettingsProps) {
  const [env, setEnv] = useState<PushEnvironmentInfo | null>(null);
  const [currentEndpoint, setCurrentEndpoint] = useState<string | null>(null);
  const [deviceCount, setDeviceCount] = useState<number>(initialDeviceCount);

  const [reminderEnabled, setReminderEnabled] = useState<boolean>(
    initialPreferences.reminder_enabled
  );
  const [reminderTime, setReminderTime] = useState<string>(
    formatTimeInput(initialPreferences.reminder_time)
  );
  const [onlyIfNotReadToday, setOnlyIfNotReadToday] = useState<boolean>(
    initialPreferences.only_if_not_read_today
  );
  const [timezone, setTimezone] = useState<string>(
    initialPreferences.timezone || "America/Sao_Paulo"
  );

  const [checking, setChecking] = useState<boolean>(true);
  const [subscribing, setSubscribing] = useState<boolean>(false);
  const [testing, setTesting] = useState<boolean>(false);
  const [savingPrefs, setSavingPrefs] = useState<boolean>(false);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const syncBrowserSubscription = useCallback(async () => {
    const detected = detectPushEnvironment();
    setEnv(detected);
    if (detected.detectedTimezone) {
      setTimezone((prev) =>
        prev === "America/Sao_Paulo" ? detected.detectedTimezone : prev
      );
    }

    if (!detected.isSupported) {
      setChecking(false);
      return;
    }

    try {
      const registration = await registerLumiServiceWorker();
      const existing = await registration?.pushManager.getSubscription();
      if (existing) {
        setCurrentEndpoint(existing.endpoint);
      } else {
        setCurrentEndpoint(null);
      }
    } catch {
      setCurrentEndpoint(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    void syncBrowserSubscription();
  }, [syncBrowserSubscription]);

  const isDeviceSubscribed = Boolean(currentEndpoint);

  async function handleEnableOnDevice() {
    setErrorMsg(null);
    setFeedback(null);

    if (!vapidPublicKey) {
      setErrorMsg(
        "A chave pública VAPID ainda não está configurada neste ambiente."
      );
      return;
    }

    const detected = detectPushEnvironment();
    setEnv(detected);

    if (detected.needsIOSInstall) {
      setErrorMsg(
        "No iPhone, adicione o Lumi à Tela de Início pelo Safari antes de ativar as notificações."
      );
      return;
    }

    if (!detected.isSupported) {
      setErrorMsg("Este navegador não oferece suporte a notificações push.");
      return;
    }

    setSubscribing(true);
    try {
      const permission = await Notification.requestPermission();
      setEnv(detectPushEnvironment());

      if (permission !== "granted") {
        setErrorMsg(
          permission === "denied"
            ? "As notificações foram bloqueadas para o Lumi. Libere nas configurações do aparelho ou navegador."
            : "Permissão de notificação não concedida."
        );
        return;
      }

      const registration = await registerLumiServiceWorker();
      if (!registration) {
        throw new Error("Service Worker indisponível.");
      }

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        });
      }

      const json = subscription.toJSON();
      const p256dh = json.keys?.p256dh;
      const auth = json.keys?.auth;

      if (!json.endpoint || !p256dh || !auth) {
        throw new Error("Não foi possível obter as chaves de push do aparelho.");
      }

      const response = await fetch("/api/push/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: json.endpoint,
          keys: { p256dh, auth },
          timezone: detected.detectedTimezone,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        deviceCount?: number;
      };

      if (!response.ok) {
        throw new Error(
          payload.error || "Não foi possível salvar a assinatura no servidor."
        );
      }

      setCurrentEndpoint(json.endpoint);
      if (typeof payload.deviceCount === "number") {
        setDeviceCount(payload.deviceCount);
      }
      setFeedback("Notificações ativadas neste aparelho! Experimente testar abaixo.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Não foi possível ativar as notificações."
      );
    } finally {
      setSubscribing(false);
    }
  }

  async function handleDisableOnDevice() {
    setErrorMsg(null);
    setFeedback(null);
    setSubscribing(true);

    try {
      const registration = await navigator.serviceWorker.getRegistration("/");
      const subscription = await registration?.pushManager.getSubscription();
      const endpoint = subscription?.endpoint || currentEndpoint;

      if (subscription) {
        await subscription.unsubscribe();
      }

      if (endpoint) {
        const response = await fetch("/api/push/subscriptions", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint }),
        });

        const payload = (await response.json().catch(() => ({}))) as {
          deviceCount?: number;
        };

        if (typeof payload.deviceCount === "number") {
          setDeviceCount(payload.deviceCount);
        }
      }

      setCurrentEndpoint(null);
      setFeedback("Notificações desativadas neste aparelho.");
    } catch {
      setErrorMsg("Não foi possível desativar as notificações neste aparelho.");
    } finally {
      setSubscribing(false);
    }
  }

  async function handleSendTest() {
    setErrorMsg(null);
    setFeedback(null);
    setTesting(true);

    try {
      const response = await fetch("/api/push/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: currentEndpoint ?? undefined,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        sent?: number;
      };

      if (!response.ok) {
        throw new Error(
          payload.error || "Não foi possível enviar a notificação de teste."
        );
      }

      setFeedback("Notificação de teste enviada! Ela deve aparecer em instantes.");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Erro ao enviar a notificação de teste."
      );
    } finally {
      setTesting(false);
    }
  }

  async function handleSavePreferences(overrides?: {
    reminder_enabled?: boolean;
    reminder_time?: string;
    only_if_not_read_today?: boolean;
  }) {
    setErrorMsg(null);
    setFeedback(null);
    setSavingPrefs(true);

    const nextEnabled = overrides?.reminder_enabled ?? reminderEnabled;
    const nextTime = overrides?.reminder_time ?? reminderTime;
    const nextOnlyIfNotRead =
      overrides?.only_if_not_read_today ?? onlyIfNotReadToday;

    try {
      const response = await fetch("/api/push/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reminder_enabled: nextEnabled,
          reminder_time: nextTime,
          timezone,
          only_if_not_read_today: nextOnlyIfNotRead,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error || "Erro ao salvar preferências.");
      }

      setFeedback(
        nextEnabled
          ? `Lembrete salvo para às ${nextTime}.`
          : "Lembrete diário pausado."
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Não foi possível salvar."
      );
    } finally {
      setSavingPrefs(false);
    }
  }

  return (
    <div className="px-5 pt-2 pb-10 space-y-5">
      {/* Guia especial para iPhone quando aberto no Safari (fora da Tela de Início) */}
      {env?.needsIOSInstall && (
        <section className="rounded-[24px] bg-[var(--lumi-gold-soft)] border border-[var(--border-warm)] p-4 space-y-3">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-2xl bg-[var(--lumi-gold)]/20 text-[var(--lumi-gold)] flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Instale o Lumi no iPhone para receber notificações
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                No iOS, a Apple só libera notificações quando o aplicativo é
                aberto pela Tela de Início:
              </p>
            </div>
          </div>

          <ol className="space-y-2 text-xs text-[var(--text-primary)] pl-1">
            <li className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-white/10 text-[var(--lumi-gold)] flex items-center justify-center font-bold shrink-0">
                1
              </span>
              <span className="flex items-center gap-1.5 flex-wrap">
                Toque no ícone <Share className="w-3.5 h-3.5 text-[var(--lumi-gold)] inline" />{" "}
                <strong>Compartilhar</strong> na barra do Safari.
              </span>
            </li>
            <li className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-white/10 text-[var(--lumi-gold)] flex items-center justify-center font-bold shrink-0">
                2
              </span>
              <span className="flex items-center gap-1.5 flex-wrap">
                Toque em <PlusSquare className="w-3.5 h-3.5 text-[var(--lumi-gold)] inline" />{" "}
                <strong>Adicionar à Tela de Início</strong> e abra o Lumi pelo
                ícone instalado.
              </span>
            </li>
          </ol>
        </section>
      )}

      {/* Aviso de permissão negada */}
      {env?.permission === "denied" && (
        <section className="rounded-[22px] bg-[var(--accent-coral-soft)] border border-[var(--accent-coral)]/35 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[var(--accent-coral)] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-[var(--text-primary)]">
              Notificações bloqueadas neste aparelho
            </p>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Para reativar, abra os Ajustes do seu aparelho (ou permissões do
              navegador), procure por <strong>Lumi</strong> e permita o envio de
              notificações.
            </p>
          </div>
        </section>
      )}

      {/* Card principal: Status neste aparelho */}
      <section className="rounded-[26px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] p-5 shadow-[0_12px_32px_rgba(0,0,0,0.45)] space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <span
              className={cn(
                "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition",
                isDeviceSubscribed
                  ? "bg-[var(--accent-mint-soft)] text-[#5CE0A4]"
                  : "bg-[var(--lumi-gold-soft)] text-[var(--lumi-gold)]"
              )}
            >
              {isDeviceSubscribed ? (
                <BellRing className="w-6 h-6" />
              ) : (
                <Bell className="w-6 h-6" />
              )}
            </span>
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Notificações neste aparelho
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {checking
                  ? "Verificando aparelho..."
                  : isDeviceSubscribed
                    ? "Ativo — pronto para receber lembretes"
                    : "Ative para receber o lembrete diário"}
              </p>
            </div>
          </div>

          <span
            className={cn(
              "px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0",
              isDeviceSubscribed
                ? "bg-[var(--accent-mint-soft)] text-[#5CE0A4]"
                : "bg-white/8 text-[var(--text-secondary)]"
            )}
          >
            {isDeviceSubscribed ? "Ativo" : "Inativo"}
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl bg-white/[0.04] border border-white/[0.06] px-3.5 py-2.5 text-xs">
          <span className="text-[var(--text-secondary)]">
            Aparelhos conectados na conta
          </span>
          <span className="font-bold text-[var(--text-primary)]">
            {deviceCount === 0
              ? "Nenhum"
              : deviceCount === 1
                ? "1 aparelho"
                : `${deviceCount} aparelhos`}
          </span>
        </div>

        <div className="flex flex-col gap-2.5">
          {!isDeviceSubscribed ? (
            <button
              type="button"
              disabled={checking || subscribing || env?.needsIOSInstall || !env?.isSupported}
              onClick={handleEnableOnDevice}
              className="w-full h-12 rounded-2xl bg-[var(--lumi-gold)] text-[var(--lumi-gold-text)] font-bold text-sm flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(245,213,101,0.28)] active:scale-[0.98] transition disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {subscribing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Bell className="w-4 h-4" />
              )}
              {subscribing ? "Ativando..." : "Ativar notificações neste aparelho"}
            </button>
          ) : (
            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                disabled={testing}
                onClick={handleSendTest}
                className="w-full h-11 rounded-2xl bg-[var(--lumi-gold)] text-[var(--lumi-gold-text)] font-bold text-sm flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(245,213,101,0.22)] active:scale-[0.98] transition disabled:opacity-50"
              >
                {testing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                {testing ? "Enviando teste..." : "Enviar notificação de teste"}
              </button>

              <button
                type="button"
                disabled={subscribing}
                onClick={handleDisableOnDevice}
                className="w-full h-10 rounded-2xl bg-white/[0.06] border border-white/10 text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-semibold text-xs flex items-center justify-center gap-2 active:scale-[0.98] transition disabled:opacity-50"
              >
                {subscribing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <BellOff className="w-3.5 h-3.5" />
                )}
                Desativar neste aparelho
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Feedback / Erros */}
      {feedback && (
        <div className="rounded-2xl bg-[var(--accent-mint-soft)] border border-[var(--accent-mint)]/35 px-4 py-3 text-xs font-medium text-[#7EF0BA] flex items-center gap-2.5">
          <Check className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl bg-[var(--accent-coral-soft)] border border-[var(--accent-coral)]/35 px-4 py-3 text-xs font-medium text-[#FFB4AC] flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Card de configuração do Lembrete Diário */}
      <section className="rounded-[26px] bg-[var(--bg-surface)] backdrop-blur-md border border-[var(--border-soft)] p-5 shadow-[0_12px_32px_rgba(0,0,0,0.45)] space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[var(--lumi-gold-soft)] text-[var(--lumi-gold)] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Lembrete diário de leitura
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Aviso gentil para manter seu hábito em dia
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={reminderEnabled}
            aria-label="Ativar ou pausar lembrete diário"
            onClick={() => {
              const next = !reminderEnabled;
              setReminderEnabled(next);
              void handleSavePreferences({ reminder_enabled: next });
            }}
            className={cn(
              "relative w-12 h-7 rounded-full transition-colors shrink-0",
              reminderEnabled ? "bg-[var(--lumi-gold)]" : "bg-white/15"
            )}
          >
            <span
              className={cn(
                "absolute top-1 left-1 w-5 h-5 rounded-full transition-transform",
                reminderEnabled
                  ? "translate-x-5 bg-[var(--lumi-gold-text)]"
                  : "translate-x-0 bg-white/80"
              )}
            />
          </button>
        </div>

        {/* Seletor de horário */}
        <div
          className={cn(
            "space-y-4 transition-opacity",
            !reminderEnabled && "opacity-50 pointer-events-none"
          )}
        >
          <div className="space-y-2.5">
            <label
              htmlFor="reminder-time"
              className="block text-xs font-semibold text-[var(--text-secondary)]"
            >
              Horário preferido
            </label>

            <div className="flex items-center gap-2.5">
              <input
                id="reminder-time"
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="flex-1 h-12 rounded-2xl bg-white/[0.06] border border-white/12 px-4 text-base font-bold text-[var(--text-primary)] focus:outline-none focus:border-[var(--lumi-gold)]"
              />
              <button
                type="button"
                disabled={savingPrefs}
                onClick={() => void handleSavePreferences()}
                className="h-12 px-5 rounded-2xl bg-white/12 hover:bg-white/18 text-[var(--text-primary)] font-bold text-xs flex items-center justify-center gap-1.5 active:scale-[0.98] transition disabled:opacity-50"
              >
                {savingPrefs ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5 text-[var(--lumi-gold)]" />
                )}
                Salvar
              </button>
            </div>

            {/* Atalhos rápidos */}
            <div className="flex items-center gap-2 flex-wrap pt-0.5">
              {QUICK_TIMES.map((preset) => {
                const active = reminderTime === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setReminderTime(preset);
                      void handleSavePreferences({ reminder_time: preset });
                    }}
                    className={cn(
                      "px-3.5 py-1.5 rounded-full text-xs font-bold border transition active:scale-95",
                      active
                        ? "bg-[var(--lumi-gold-soft)] border-[var(--border-warm)] text-[var(--lumi-gold)]"
                        : "bg-white/[0.04] border-white/10 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Opção inteligente: só avisar se ainda não leu hoje */}
          <div className="rounded-2xl bg-white/[0.04] border border-white/[0.07] p-3.5 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[var(--lumi-gold)]" />
                Só avisar se ainda não li hoje
              </p>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                Se você já marcou leitura no dia ou usou o cronômetro, o Lumi
                não envia o lembrete.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={onlyIfNotReadToday}
              aria-label="Só avisar se ainda não registrou leitura hoje"
              onClick={() => {
                const next = !onlyIfNotReadToday;
                setOnlyIfNotReadToday(next);
                void handleSavePreferences({ only_if_not_read_today: next });
              }}
              className={cn(
                "relative w-11 h-6 rounded-full transition-colors shrink-0",
                onlyIfNotReadToday ? "bg-[var(--accent-mint)]" : "bg-white/15"
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform",
                  onlyIfNotReadToday ? "translate-x-5" : "translate-x-0"
                )}
              />
            </button>
          </div>

          <p className="text-[11px] text-[var(--text-secondary)] pl-1">
            {formatTimezoneLabel(timezone)} · O envio ocorre automaticamente na
            janela de até 15 minutos após o horário escolhido.
          </p>
        </div>
      </section>
    </div>
  );
}
