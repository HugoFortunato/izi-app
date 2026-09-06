"use client";

import { useActionState, useEffect, useState } from "react";
import { Loader } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import AuthShell from "@/components/auth/auth-shell";
import ScheduleForm, {
  type ProfessionalData,
} from "@/components/schedule-form";
import type { PublicService } from "@/lib/services";
import type { PublicTestimonial } from "@/lib/profile";
import {
  doCancelAppointment,
  type ScheduleState,
} from "@/app/(schedule)/schedule/[id]/actions";
import {
  authErrorClass,
  authPrimaryButtonClass,
  authSecondaryButtonClass,
} from "@/components/auth/styles";
import { useWhatsAppHandoff } from "@/hooks/useWhatsAppHandoff";
import { privateCardClass } from "@/components/private/styles";
import { cn } from "@/lib/utils";

const cancelInitial: ScheduleState = { success: false, error: "" };

type ManageView = "menu" | "reschedule" | "cancel";

export default function ManageAppointment({
  professionalId,
  professionalData,
  appointmentId,
  services = [],
  testimonials = [],
  rescheduleDurationMinutes = null,
}: {
  professionalId: string;
  professionalData: ProfessionalData;
  appointmentId: string;
  services?: PublicService[];
  testimonials?: PublicTestimonial[];
  rescheduleDurationMinutes?: number | null;
}) {
  const [view, setView] = useState<ManageView>("menu");
  const [cancelState, cancelAction, cancelPending] = useActionState(
    doCancelAppointment,
    cancelInitial
  );

  const professionalName = professionalData?.name || "o profissional";
  const cancelWhatsappUrl = cancelState.success
    ? cancelState.whatsappUrl
    : undefined;

  useWhatsAppHandoff(cancelWhatsappUrl);

  useEffect(() => {
    if (cancelState.success) {
      toast.success("Agendamento cancelado", {
        description: "O horário voltou a ficar livre na agenda.",
      });
    } else if (cancelState.error) {
      toast.error("Não foi possível cancelar", {
        description: cancelState.error,
      });
    }
  }, [cancelState]);

  if (view === "reschedule") {
    return (
      <ScheduleForm
        professionalId={professionalId}
        professionalData={professionalData}
        mode="reschedule"
        initialAppointmentId={appointmentId}
        services={services}
        testimonials={testimonials}
        rescheduleDurationMinutes={rescheduleDurationMinutes}
      />
    );
  }

  if (cancelState.success) {
    return (
      <AuthShell
        kicker="agenda · cancelado"
        title="Agendamento cancelado."
        description={`O horário com ${professionalName} foi liberado.`}
      >
        <div className="space-y-6">
          <div className="lg:hidden">
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
              agenda · cancelado
            </p>
          </div>
          <div>
            <h2 className="text-3xl font-medium tracking-tight text-zinc-100">
              Pronto
            </h2>
            <p className="mt-2 text-zinc-400">
              Seu horário foi cancelado. Se quiser, marque outro quando
              precisar.
            </p>
            {cancelWhatsappUrl ? (
              <p className="mt-3 text-sm text-zinc-500">
                Abrindo o WhatsApp para avisar {professionalName}…
              </p>
            ) : null}
          </div>
          {cancelWhatsappUrl ? (
            <Button asChild className={authPrimaryButtonClass}>
              <a href={cancelWhatsappUrl}>Avisar no WhatsApp</a>
            </Button>
          ) : null}
          <Button
            type="button"
            variant={cancelWhatsappUrl ? "ghost" : "default"}
            className={
              cancelWhatsappUrl
                ? authSecondaryButtonClass
                : authPrimaryButtonClass
            }
            onClick={() => {
              window.location.href = `/schedule/${professionalId}`;
            }}
          >
            Ver agenda de novo
          </Button>
        </div>
      </AuthShell>
    );
  }

  if (view === "cancel") {
    return (
      <AuthShell
        kicker="agenda · cancelar"
        title="Cancelar horário?"
        description={`Isso remove o agendamento com ${professionalName}.`}
      >
        <div className="space-y-6">
          <div className="lg:hidden">
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
              agenda · cancelar
            </p>
          </div>
          <section className={cn(privateCardClass, "p-5")}>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
              código
            </p>
            <p className="mt-3 font-mono text-2xl tracking-tight text-zinc-100">
              {appointmentId}
            </p>
          </section>
          <form action={cancelAction} className="space-y-3">
            <input
              type="hidden"
              name="professional_id"
              value={professionalId}
            />
            <input type="hidden" name="appointment_id" value={appointmentId} />
            <Button
              type="submit"
              className={authPrimaryButtonClass}
              disabled={cancelPending}
            >
              {cancelPending ? (
                <Loader className="h-4 w-4 animate-spin" />
              ) : (
                "Confirmar cancelamento"
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className={authSecondaryButtonClass}
              onClick={() => setView("menu")}
              disabled={cancelPending}
            >
              Voltar
            </Button>
          </form>
          {cancelState.error ? (
            <div className={authErrorClass}>
              <p>{cancelState.error}</p>
            </div>
          ) : null}
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      kicker="agenda · gerenciar"
      title="Reagendar ou cancelar."
      description={`Gerencie seu horário com ${professionalName}.`}
    >
      <div className="space-y-8">
        <div className="lg:hidden">
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
            agenda · gerenciar
          </p>
        </div>
        <div>
          <h2 className="text-3xl font-medium tracking-tight text-zinc-100">
            Seu agendamento
          </h2>
          <p className="mt-2 text-zinc-400">
            Escolha se quer marcar outro horário ou cancelar este.
          </p>
        </div>
        <section className={cn(privateCardClass, "p-5")}>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
            código
          </p>
          <p className="mt-3 font-mono text-2xl tracking-tight text-zinc-100">
            {appointmentId}
          </p>
        </section>
        <div className="space-y-3">
          <Button
            type="button"
            className={authPrimaryButtonClass}
            onClick={() => setView("reschedule")}
          >
            Reagendar
          </Button>
          <Button
            type="button"
            variant="ghost"
            className={authSecondaryButtonClass}
            onClick={() => setView("cancel")}
          >
            Cancelar agendamento
          </Button>
        </div>
      </div>
    </AuthShell>
  );
}
