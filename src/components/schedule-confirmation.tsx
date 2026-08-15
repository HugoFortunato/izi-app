"use client";

import React, { useState } from "react";
import { CheckCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import ScheduleForm, { ProfessionalData } from "@/components/schedule-form";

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
  const [isRescheduling, setIsRescheduling] = useState(false);

  const formattedDate = date
    ? date.split("-").reverse().join("/").slice(0, 5)
    : "";

  if (isRescheduling) {
    return (
      <ScheduleForm
        professionalId={professionalId}
        professionalData={professionalData}
        mode="reschedule"
        initialAppointmentId={appointmentId}
      />
    );
  }

  return (
    <div className="w-full max-w-md mx-auto p-6 space-y-6 text-center">
      <div className="flex flex-col items-center space-y-3">
        <CheckCircle className="w-14 h-14 text-green-600" />
        <h1 className="text-xl font-bold">Agendamento confirmado!</h1>
        <p className="text-gray-600">
          Seu horário com {professionalData?.name || "o profissional"} foi
          reservado
          {formattedDate ? ` para ${formattedDate}` : ""}
          {time ? ` às ${time}` : ""}.
        </p>
      </div>

      {appointmentId && (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
          <p className="text-sm text-gray-500">ID do agendamento</p>
          <p className="text-lg font-semibold">{appointmentId}</p>
          <p className="mt-1 text-xs text-gray-400">
            Guarde este ID caso queira reagendar.
          </p>
        </div>
      )}

      <div className="space-y-3">
        <p className="font-medium">Deseja reagendar?</p>
        <div className="flex gap-3">
          <Button
            type="button"
            className="flex-1"
            onClick={() => setIsRescheduling(true)}
          >
            Sim, reagendar
          </Button>
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => window.close()}
          >
            Não, obrigado
          </Button>
        </div>
      </div>
    </div>
  );
}
