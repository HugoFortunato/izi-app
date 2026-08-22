"use client";

import { toast } from "sonner";
import { Loader } from "lucide-react";
import { useRouter } from "next/navigation";
import React, { useActionState, useState, useEffect } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

import { usePhoneMask } from "@/hooks/usePhoneMask";
import { createClient } from "@/utils/supabase/client";
import {
  doSchedule,
  doReschedule,
} from "@/app/(schedule)/schedule/[id]/actions";
import { cn } from "@/lib/utils";
import { whatsappStorageKey } from "@/lib/whatsapp-messages";
import AuthShell from "@/components/auth/auth-shell";
import {
  authErrorClass,
  authInputClass,
  authLabelClass,
  authPrimaryButtonClass,
} from "@/components/auth/styles";

type Weekday =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

type AvailableDays = Partial<Record<Weekday, string[]>>;

export interface ProfessionalData {
  id: string;
  name: string;
  available_days: AvailableDays | Record<string, string[]> | null;
}

type ScheduleState =
  | {
      success: true;
      error?: undefined;
      whatsappUrl?: string;
      appointmentId?: number;
    }
  | { success?: false; error: string };

export default function ScheduleForm({
  professionalId,
  professionalData,
  mode = "create",
  initialAppointmentId = "",
}: {
  professionalId: string;
  professionalData: ProfessionalData;
  mode?: "create" | "reschedule";
  initialAppointmentId?: string;
}) {
  const router = useRouter();
  const isReschedule = mode === "reschedule";

  const weekDays = [
    "Domingo",
    "Segunda-feira",
    "Terça-feira",
    "Quarta-feira",
    "Quinta-feira",
    "Sexta-feira",
    "Sábado",
  ];

  const phoneMask = usePhoneMask("");
  const supabase = createClient();

  const [form, setForm] = useState({
    clientName: "",
    clientPhone: "",
    selectedDate: "",
    selectedTime: "",
    selectedWeekday: "",
    reason: "",
    appointmentId: initialAppointmentId,
  });
  const [occupiedTimes, setOccupiedTimes] = useState<string[]>([]);
  const [state, formAction, isPending] = useActionState<
    ScheduleState,
    FormData
  >(isReschedule ? doReschedule : doSchedule, {
    success: false,
    error: "",
  });

  const getDateLabels = (day: string) => {
    const dayNumber = day.split("/")[0];
    const monthNumber = Number(day.split("/")[1]) - 1;

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    if (Number(monthNumber) > currentMonth) {
      const dayOfWeek =
        weekDays[
          new Date(currentYear, currentMonth + 1, Number(dayNumber)).getDay()
        ];

      return dayOfWeek;
    } else {
      const dayOfWeek =
        weekDays[
          new Date(currentYear, currentMonth, Number(dayNumber)).getDay()
        ];

      return dayOfWeek;
    }
  };

  const isFutureOrTodayDate = (day: string) => {
    const [dayNumber, monthNumber] = day.split("/").map(Number);

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    if (monthNumber - 1 > currentMonth) {
      return true;
    }

    if (monthNumber - 1 === currentMonth) {
      const dateToCheck = new Date(currentYear, monthNumber - 1, dayNumber);
      return dateToCheck >= today;
    }

    if (
      monthNumber - 1 < currentMonth &&
      currentMonth >= 10 &&
      monthNumber <= 3
    ) {
      return true;
    }

    return false;
  };

  const fetchOccupiedTimes = async (date: string) => {
    try {
      const { data, error } = await supabase.rpc("get_appointment_slots", {
        p_professional_id: professionalId,
        p_date: date,
      });

      if (error) {
        console.error("Erro ao buscar horários ocupados:", error.message);
        return;
      }

      const rows = (data ?? []) as { slot_time: string }[];
      setOccupiedTimes(rows.map((appointment) => appointment.slot_time));
    } catch (error) {
      console.error("Erro ao buscar horários ocupados:", error);
    }
  };

  const isTimeInPast = (time: string, selectedDate: string) => {
    if (!selectedDate) return false;

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [yearStr, monthStr, dayStr] = selectedDate.split("-");
    const selectedDateObj = new Date(
      Number(yearStr),
      Number(monthStr) - 1,
      Number(dayStr)
    );

    if (selectedDateObj.getTime() !== today.getTime()) {
      return false;
    }

    const [hours, minutes] = time.split(":").map(Number);
    const timeDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      hours,
      minutes
    );

    return timeDate <= now;
  };

  const handleChange = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhoneChange = (value: string) => {
    const formattedPhone = phoneMask.handleChange(value);
    setForm((prev) => ({ ...prev, clientPhone: formattedPhone }));
  };

  useEffect(() => {
    if (state?.success) {
      if (isReschedule) {
        toast.success("Reagendamento solicitado!", {
          description: `Novo horário: ${form.selectedDate} às ${form.selectedTime}`,
          duration: 5000,
        });
        return;
      }

      toast.success("Agendamento realizado com sucesso!", {
        description: `Seu agendamento foi confirmado para ${form.selectedDate} às ${form.selectedTime}`,
        duration: 5000,
      });

      const appointmentId = String(state.appointmentId ?? "");

      // window.open here is blocked on mobile (not a direct tap). Hand off to
      // the confirmation page, which opens WhatsApp more reliably.
      if (state.whatsappUrl && appointmentId) {
        try {
          sessionStorage.setItem(
            whatsappStorageKey(appointmentId),
            state.whatsappUrl
          );
        } catch {
          // Private mode / quota — confirmation still shows a WhatsApp button.
        }
      }

      const params = new URLSearchParams({
        appointmentId,
        date: form.selectedDate,
        time: form.selectedTime,
        weekday: form.selectedWeekday,
      });
      router.push(
        `/schedule/${professionalId}/confirmation?${params.toString()}`
      );

      setForm({
        clientName: "",
        clientPhone: "",
        selectedDate: "",
        selectedTime: "",
        selectedWeekday: "",
        reason: "",
        appointmentId: initialAppointmentId,
      });
      setOccupiedTimes([]);

      phoneMask.setValue("");
    } else if (state?.error) {
      toast.error("Erro ao realizar agendamento", {
        description: state.error,
        duration: 5000,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.success]);

  const availableDates = Object.keys(
    professionalData?.available_days ?? {}
  ).filter((day) => isFutureOrTodayDate(day));

  const availableTimes = (
    professionalData?.available_days?.[form.selectedWeekday as Weekday] || []
  )
    .filter((time) => !occupiedTimes.includes(time))
    .filter((time) => !isTimeInPast(time, form.selectedDate))
    .sort((a, b) => a.localeCompare(b));

  const chipClass = (selected: boolean) =>
    cn(
      "rounded-full border text-sm shadow-none",
      selected
        ? "border-zinc-100 bg-zinc-100 text-zinc-950 hover:bg-white"
        : "border-white/15 bg-white/[0.04] text-zinc-200 hover:bg-white/10 hover:text-zinc-100"
    );

  const professionalName = professionalData?.name || "o profissional";

  return (
    <AuthShell
      kicker={isReschedule ? "agenda · reagendar" : "agenda · agendar"}
      title={isReschedule ? "Novo horário." : "Escolha seu horário."}
      description={
        isReschedule
          ? `Escolha o novo dia e horário com ${professionalName}.`
          : `Agendamento com ${professionalName}. Selecione o dia, o horário e deixe seu contato.`
      }
      align="start"
      wide
    >
      <form action={formAction} className="space-y-6">
        <div className="lg:hidden">
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
            {isReschedule ? "agenda · reagendar" : "agenda · agendar"}
          </p>
          <h2 className="mt-3 text-3xl font-medium tracking-tight text-zinc-100">
            {isReschedule ? "Reagendar" : "Agendar"} com {professionalName}
          </h2>
          <p className="mt-2 text-zinc-400">
            {isReschedule
              ? "Escolha o novo dia e horário."
              : "Escolha o dia, o horário e deixe seu contato."}
          </p>
        </div>

        <div className="hidden lg:block">
          <h2 className="text-3xl font-medium tracking-tight text-zinc-100">
            {isReschedule ? "Reagendar" : "Agendar"}
          </h2>
          <p className="mt-2 text-zinc-400">
            {isReschedule
              ? "Confirme o novo dia e o horário."
              : "Preencha os passos abaixo para confirmar."}
          </p>
        </div>

        <input type="hidden" name="professional_id" value={professionalId} />
        <input type="hidden" name="date" value={form.selectedDate} />
        <input
          type="hidden"
          name="client_phone"
          value={phoneMask.getUnmaskedValue()}
        />
        <input type="hidden" name="time" value={form.selectedTime} />

        {isReschedule && (
          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <Label htmlFor="appointment_id" className={authLabelClass}>
              ID do agendamento
            </Label>
            <Input
              id="appointment_id"
              name="appointment_id"
              type="text"
              value={form.appointmentId}
              onChange={(e) => handleChange("appointmentId", e.target.value)}
              placeholder="Código do agendamento"
              className={authInputClass}
            />
          </section>
        )}

        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
            01 · dia
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {availableDates.map((day) => (
              <Button
                id="date"
                name="date"
                key={day}
                type="button"
                size="sm"
                className={chipClass(form.selectedWeekday === day)}
                onClick={() => {
                  const formattedDate = `${new Date().getFullYear()}-${day.split("/")[1].padStart(2, "0")}-${day.split("/")[0].padStart(2, "0")}`;
                  setForm((prev) => ({
                    ...prev,
                    selectedWeekday: day,
                    selectedTime: "",
                    selectedDate: formattedDate,
                  }));
                  fetchOccupiedTimes(formattedDate);
                }}
              >
                {day} · {getDateLabels(day)}
              </Button>
            ))}
          </div>
        </section>

        {form.selectedWeekday && (
          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
              02 · horário
            </p>
            {availableTimes.length === 0 ? (
              <p className="mt-4 text-sm text-red-300">
                {occupiedTimes.length > 0
                  ? "Data indisponível. Por favor, escolha outra data."
                  : "Não há horários disponíveis para esta data."}
              </p>
            ) : (
              <div className="mt-4 flex flex-wrap gap-2">
                {availableTimes.map((time) => (
                  <Button
                    key={time}
                    type="button"
                    size="sm"
                    className={chipClass(form.selectedTime === time)}
                    onClick={() => handleChange("selectedTime", time)}
                  >
                    {time}
                  </Button>
                ))}
              </div>
            )}
          </section>
        )}

        {!isReschedule && (
          <section className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
              03 · seus dados
            </p>
            <div>
              <Label htmlFor="client_name" className={authLabelClass}>
                Seu nome
              </Label>
              <Input
                id="client_name"
                name="client_name"
                type="text"
                value={form.clientName}
                onChange={(e) => handleChange("clientName", e.target.value)}
                className={authInputClass}
              />
            </div>

            <div>
              <Label htmlFor="client_phone" className={authLabelClass}>
                Telefone
              </Label>
              <Input
                id="client_phone"
                type="text"
                value={form.clientPhone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                placeholder="(11) 99999-9999"
                maxLength={15}
                className={authInputClass}
              />
            </div>

            <div>
              <Label htmlFor="reason" className={authLabelClass}>
                Motivo
              </Label>
              <Input
                id="reason"
                name="reason"
                type="text"
                value={form.reason}
                onChange={(e) => handleChange("reason", e.target.value)}
                placeholder="Ex: barba e cabelo"
                className={authInputClass}
              />
            </div>
          </section>
        )}

        <Button
          disabled={
            isPending ||
            (isReschedule
              ? !form.appointmentId || !form.selectedTime || !form.selectedDate
              : !form.clientPhone ||
                !form.reason ||
                !form.selectedTime ||
                !form.selectedDate)
          }
          type="submit"
          className={authPrimaryButtonClass}
        >
          {isPending && <Loader className="animate-spin" />}
          {isReschedule ? "Confirmar reagendamento" : "Confirmar agendamento"}
        </Button>

        {state?.error && (
          <div className={authErrorClass}>
            <p>{state.error}</p>
          </div>
        )}
      </form>
    </AuthShell>
  );
}
