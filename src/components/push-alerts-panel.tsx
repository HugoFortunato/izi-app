"use client";

import { useEffect, useState, useTransition } from "react";
import { Loader } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  removePushSubscription,
  savePushSubscription,
  sendTestPush,
} from "@/app/(private)/account/actions";
import {
  canUseWebPush,
  registerPushWorker,
  urlBase64ToUint8Array,
} from "@/lib/push-client";
import { cn } from "@/lib/utils";
import {
  authPrimaryButtonClass,
  authSecondaryButtonClass,
} from "@/components/auth/styles";

type Support = "checking" | "ready" | "unsupported" | "insecure";

export default function PushAlertsPanel({ enabled }: { enabled: boolean }) {
  const [support, setSupport] = useState<Support>("checking");
  const [isOn, setIsOn] = useState(enabled);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    if (!window.isSecureContext) {
      setSupport("insecure");
      return;
    }

    setSupport(canUseWebPush() ? "ready" : "unsupported");
  }, []);

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  const activate = () => {
    startTransition(async () => {
      if (!publicKey) {
        toast.error("Chave de push ausente. Confira as envs VAPID.");
        return;
      }

      const permission = await Notification.requestPermission();

      if (permission !== "granted") {
        toast.error("Permissão recusada. Ative as notificações do navegador.");
        return;
      }

      try {
        const registration = await registerPushWorker();
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
        const json = subscription.toJSON();

        if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
          toast.error("O navegador não devolveu uma inscrição válida.");
          return;
        }

        const result = await savePushSubscription({
          endpoint: json.endpoint,
          keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
          userAgent: navigator.userAgent,
        });

        if (!result.success) {
          toast.error(result.error || "Não foi possível ativar.");
          return;
        }

        setIsOn(true);
        toast.success("Avisos ativados", { description: result.message });
      } catch {
        toast.error("Não foi possível ativar os avisos neste aparelho.");
      }
    });
  };

  const deactivate = () => {
    startTransition(async () => {
      try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();

        if (subscription) {
          await removePushSubscription(subscription.endpoint);
          await subscription.unsubscribe();
        }

        setIsOn(false);
        toast.success("Avisos desativados neste aparelho.");
      } catch {
        toast.error("Não foi possível desativar.");
      }
    });
  };

  const test = () => {
    startTransition(async () => {
      const result = await sendTestPush();

      if (!result.success) {
        toast.error(result.error || "Falha no teste.");
        return;
      }

      toast.success("Aviso enviado", {
        description: "Olhe as notificações do celular.",
      });
    });
  };

  if (support === "checking") {
    return <p className="text-sm text-zinc-400">Verificando este aparelho…</p>;
  }

  if (support === "insecure") {
    return (
      <p className="text-sm text-zinc-400">
        Abra o izi em HTTPS (o endereço da Vercel) para ligar os avisos no
        celular. localhost no computador também funciona.
      </p>
    );
  }

  if (support === "unsupported") {
    return (
      <p className="text-sm text-zinc-400">
        Este navegador não aceita push. No iPhone use o Safari e adicione o izi
        à tela inicial. No Android, o Chrome.
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h4 className="text-sm font-medium text-zinc-100">10 minutos antes</h4>
        <p className="mt-1 text-sm text-zinc-400">
          O celular avisa quando um horário está a cerca de 10 minutos. Não
          precisa deixar o painel aberto.
        </p>
        <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500">
          {isOn ? "ligado neste aparelho" : "desligado neste aparelho"}
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        {isOn ? (
          <Button
            type="button"
            className={cn(authSecondaryButtonClass, "sm:w-auto sm:px-6")}
            onClick={deactivate}
            disabled={isPending}
          >
            {isPending ? (
              <Loader className="h-4 w-4 animate-spin" />
            ) : (
              "Desativar neste aparelho"
            )}
          </Button>
        ) : (
          <Button
            type="button"
            className={cn(authPrimaryButtonClass, "sm:w-auto sm:px-6")}
            onClick={activate}
            disabled={isPending}
          >
            {isPending ? (
              <Loader className="h-4 w-4 animate-spin" />
            ) : (
              "Ativar avisos"
            )}
          </Button>
        )}

        <Button
          type="button"
          variant="ghost"
          className={cn(authSecondaryButtonClass, "sm:w-auto sm:px-6")}
          onClick={test}
          disabled={isPending || !isOn}
        >
          Enviar aviso de teste
        </Button>
      </div>
    </div>
  );
}
