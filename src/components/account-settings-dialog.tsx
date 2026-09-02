"use client";

import { useEffect, useState } from "react";
import { Bell, CreditCard, KeyRound, Loader, UserRound } from "lucide-react";
import { toast } from "sonner";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import ChangePasswordForm from "@/components/change-password-form";
import PushAlertsPanel from "@/components/push-alerts-panel";
import {
  updateAccountProfile,
  type AccountFormState,
} from "@/app/(private)/account/actions";
import { usePhoneMask } from "@/hooks/usePhoneMask";
import { cn } from "@/lib/utils";
import {
  authInputClass,
  authLabelClass,
  authPrimaryButtonClass,
  authSecondaryButtonClass,
} from "@/components/auth/styles";

type TabId = "dados" | "senha" | "avisos" | "plano";

const TABS: {
  id: TabId;
  label: string;
  hint: string;
  icon: typeof UserRound;
}[] = [
  {
    id: "dados",
    label: "Dados da conta",
    hint: "E-mail e celular",
    icon: UserRound,
  },
  {
    id: "senha",
    label: "Senha",
    hint: "Acesso à conta",
    icon: KeyRound,
  },
  {
    id: "avisos",
    label: "Avisos",
    hint: "10 minutos antes",
    icon: Bell,
  },
  {
    id: "plano",
    label: "Assinatura",
    hint: "Cancelar e faturas",
    icon: CreditCard,
  },
];

const profileInitial: AccountFormState = { success: false };

export default function AccountSettingsDialog({
  open,
  onOpenChange,
  userName,
  email,
  phone,
  canManagePlan,
  pushEnabled = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userName?: string;
  email?: string;
  phone?: string;
  canManagePlan: boolean;
  pushEnabled?: boolean;
}) {
  const [tab, setTab] = useState<TabId>("dados");
  const active = TABS.find((item) => item.id === tab) ?? TABS[0];
  const displayName = userName || "Conta";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl overflow-hidden p-0 sm:max-h-[min(90vh,36rem)]">
        <DialogTitle className="sr-only">Configurações da conta</DialogTitle>
        <div className="flex min-h-[28rem] flex-col sm:h-[min(90vh,36rem)] sm:flex-row">
          <aside className="shrink-0 border-b border-white/10 sm:w-56 sm:border-b-0 sm:border-r">
            <div className="flex items-center gap-3 border-b border-white/10 px-4 py-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/10 font-mono text-xs text-zinc-200">
                {displayName.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm text-zinc-100">{displayName}</p>
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
                  sua conta
                </p>
              </div>
            </div>
            <nav className="flex gap-1 overflow-x-auto p-2 sm:flex-col sm:overflow-visible sm:p-3">
              {TABS.map((item) => {
                const Icon = item.icon;
                const selected = tab === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={cn(
                      "flex min-w-max items-center gap-2 rounded-lg px-3 py-2 text-left text-sm",
                      selected
                        ? "bg-white/10 text-zinc-100"
                        : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100"
                    )}
                  >
                    <span
                      className={cn(
                        "hidden h-4 w-0.5 rounded-full sm:block",
                        selected ? "bg-zinc-100" : "bg-transparent"
                      )}
                    />
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          <section className="min-h-0 flex-1 overflow-y-auto p-6 pr-12">
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
              conta · {active.hint}
            </p>
            <h3 className="mt-2 text-xl font-medium tracking-tight text-zinc-100">
              {active.label}
            </h3>
            <div className="mt-6 border-t border-white/10 pt-6">
              {tab === "dados" && (
                <ProfilePanel
                  initialEmail={email ?? ""}
                  initialPhone={phone ?? ""}
                />
              )}
              {tab === "senha" && <ChangePasswordForm />}
              {tab === "avisos" && <PushAlertsPanel enabled={pushEnabled} />}
              {tab === "plano" && <PlanPanel canManagePlan={canManagePlan} />}
            </div>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ProfilePanel({
  initialEmail,
  initialPhone,
}: {
  initialEmail: string;
  initialPhone: string;
}) {
  const mask = usePhoneMask(initialPhone);
  const [state, formAction, isPending] = useActionState(
    updateAccountProfile,
    profileInitial
  );

  useEffect(() => {
    if (state.success && state.message) {
      toast.success("Dados atualizados", { description: state.message });
    }
  }, [state.message, state.success]);

  return (
    <form action={formAction} className="space-y-8">
      <div className="space-y-4">
        <div>
          <h4 className="text-sm font-medium text-zinc-100">E-mail</h4>
          <p className="mt-1 text-sm text-zinc-400">
            Usado para entrar na conta. Se o projeto pedir confirmação, o login
            só muda depois de clicar no link do novo endereço.
          </p>
        </div>
        <div>
          <Label htmlFor="account-email" className={authLabelClass}>
            E-mail
          </Label>
          <Input
            id="account-email"
            name="email"
            type="email"
            required
            defaultValue={initialEmail}
            className={authInputClass}
            placeholder="voce@email.com"
            disabled={isPending}
          />
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <h4 className="text-sm font-medium text-zinc-100">Celular</h4>
          <p className="mt-1 text-sm text-zinc-400">
            Usado no WhatsApp quando um cliente agenda com você.
          </p>
        </div>
        <div>
          <Label htmlFor="account-phone" className={authLabelClass}>
            Número
          </Label>
          <Input
            id="account-phone"
            name="phone"
            type="tel"
            required
            maxLength={15}
            value={mask.value}
            onChange={(e) => mask.handleChange(e.target.value)}
            className={authInputClass}
            placeholder="(11) 99999-9999"
            disabled={isPending}
          />
        </div>
      </div>

      {state.error && (
        <p className="font-mono text-sm text-red-200">{state.error}</p>
      )}

      <Button
        type="submit"
        className={cn(authPrimaryButtonClass, "sm:w-auto sm:px-6")}
        disabled={isPending}
      >
        {isPending ? "Salvando..." : "Salvar dados"}
      </Button>
    </form>
  );
}

function PlanPanel({ canManagePlan }: { canManagePlan: boolean }) {
  const [isPending, setIsPending] = useState(false);

  const openPortal = async () => {
    setIsPending(true);

    try {
      const response = await fetch("/api/billing/portal", { method: "POST" });
      const payload = (await response.json()) as {
        url?: string;
        error?: string;
      };

      if (!response.ok || !payload.url) {
        toast.error(payload.error || "Não foi possível abrir o portal.");
        return;
      }

      window.location.href = payload.url;
    } catch {
      toast.error("Erro ao abrir o portal da Stripe.");
    } finally {
      setIsPending(false);
    }
  };

  if (!canManagePlan) {
    return (
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-zinc-100">
          Cancelar assinatura
        </h4>
        <p className="text-sm text-zinc-400">
          Não há assinatura Stripe nesta conta. Trial e contas cortesia não
          cancelam por aqui.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-sm font-medium text-zinc-100">
          Cancelar assinatura
        </h4>
        <p className="mt-1 text-sm text-zinc-400">
          Cancelar, trocar cartão e ver faturas ficam no portal da Stripe. A Izi
          só atualiza o acesso quando o webhook chegar.
        </p>
      </div>
      <Button
        type="button"
        className={cn(authSecondaryButtonClass, "sm:w-auto sm:px-6")}
        onClick={() => void openPortal()}
        disabled={isPending}
      >
        {isPending ? (
          <Loader className="h-4 w-4 animate-spin" />
        ) : (
          "Abrir portal da Stripe"
        )}
      </Button>
    </div>
  );
}
