"use client";

import React, { useState } from "react";
import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import AuthShell from "@/components/auth/auth-shell";
import {
  authPrimaryButtonClass,
  authSecondaryButtonClass,
} from "@/components/auth/styles";
import { ProfessionalData } from "@/components/schedule-form";
import ManageAppointment from "@/components/manage-appointment";
import { getAppointmentManageUrl } from "@/lib/whatsapp-messages";

export default function ScheduleConfirmation({
  professionalId,
  professionalData,
  appointmentId,
  date,
  time,
}: {
  professionalId: string;
  professionalData: ProfessionalData;
  appointmentId: string;
  date: string;
  time: string;
  weekday: string;
}) {
  const [managing, setManaging] = useState(false);

  const professionalName = professionalData?.name || "o profissional";
  const formattedDate = date
    ? date.split("-").reverse().join("/").slice(0, 5)
    : "";
  const manageUrl = appointmentId
    ? getAppointmentManageUrl(professionalId, appointmentId)
    : "";

  if (managing && appointmentId) {
    return (
      <ManageAppointment
        professionalId={professionalId}
        professionalData={professionalData}
        appointmentId={appointmentId}
      />
    );
  }

  return (
    <AuthShell
      kicker="agenda · confirmado"
      title="Horário reservado."
      description={`Seu agendamento com ${professionalName} está confirmado.`}
    >
      <div className="space-y-8">
        <div className="lg:hidden">
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
            agenda · confirmado
          </p>
        </div>

        <div>
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-emerald-400/20 bg-emerald-400/10">
            <Check className="h-5 w-5 text-emerald-300" />
          </div>
          <h2 className="mt-5 text-3xl font-medium tracking-tight text-zinc-100">
            Agendamento confirmado
          </h2>
          <p className="mt-2 text-zinc-400">
            Horário com {professionalName}
            {formattedDate ? ` em ${formattedDate}` : ""}
            {time ? ` às ${time}` : ""}.
          </p>
        </div>

        {appointmentId && (
          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
              Código do agendamento
            </p>
            <p className="mt-3 font-mono text-2xl tracking-tight text-zinc-100">
              {appointmentId}
            </p>
            <p className="mt-2 text-sm text-zinc-500">
              Use este código ou o link abaixo para reagendar ou cancelar.
            </p>
            {manageUrl ? (
              <a
                href={manageUrl}
                className="mt-3 block break-all font-mono text-xs text-zinc-400 underline decoration-white/20 underline-offset-4 hover:text-zinc-100"
              >
                {manageUrl}
              </a>
            ) : null}
          </section>
        )}

        <div className="space-y-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500">
            Precisa mudar?
          </p>
          <Button
            type="button"
            className={authPrimaryButtonClass}
            onClick={() => setManaging(true)}
          >
            Reagendar ou cancelar
          </Button>
          <Button
            type="button"
            variant="ghost"
            className={authSecondaryButtonClass}
            onClick={() => window.close()}
          >
            Fechar
          </Button>
        </div>
      </div>
    </AuthShell>
  );
}
