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
} from "@/app/(schedule)/schedule/[id]/action";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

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
  available_days: AvailableDays;
  created_at: string;
  email: string;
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
      const { data } = await supabase
        .from("appointments")
        .select("time")
        .eq("professional_id", professionalId)
        .eq("date", date);

      if (data) {
        const times = data.map((appointment) => appointment.time);
        setOccupiedTimes(times);
      }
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

      // Abre o WhatsApp em nova aba e leva o cliente para a tela de confirmação
      if (state?.whatsappUrl) {
        window.open(state.whatsappUrl, "_blank");
      }

      const params = new URLSearchParams({
        appointmentId: String(state.appointmentId ?? ""),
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

  return (
    <form action={formAction} className="w-full max-w-md mx-auto p-4 space-y-4">
      <h1 className="text-xl font-bold">
        {isReschedule ? "Reagendar" : "Agendamento"} com{" "}
        {professionalData?.name || "..."}
      </h1>

      <input type="hidden" name="professional_id" value={professionalId} />
      <input type="hidden" name="date" value={form.selectedDate} />
      <input
        type="hidden"
        name="client_phone"
        value={phoneMask.getUnmaskedValue()}
      />

      {isReschedule && (
        <div className="space-y-2">
          <Label htmlFor="appointment_id">ID do agendamento</Label>
          <Input
            id="appointment_id"
            name="appointment_id"
            type="text"
            value={form.appointmentId}
            onChange={(e) => handleChange("appointmentId", e.target.value)}
            placeholder="ID enviado pelo WhatsApp"
          />
        </div>
      )}

      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          {Object.keys(professionalData?.available_days ?? {})
            .filter((day) => isFutureOrTodayDate(day))
            .map((day) => (
              <Button
                id="date"
                name="date"
                key={day}
                type="button"
                variant={form.selectedWeekday === day ? "default" : "outline"}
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
                {day.charAt(0).toUpperCase() + day.slice(1)} -{" "}
                {getDateLabels(day)}
              </Button>
            ))}
        </div>
      </div>

      {form.selectedWeekday && (
        <div className="space-y-2">
          <Label htmlFor="time">Horário</Label>
          <Select
            name="time"
            value={form.selectedTime}
            onValueChange={(value) => handleChange("selectedTime", value)}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Selecione um horário..." />
            </SelectTrigger>
            <SelectContent>
              {(
                professionalData?.available_days?.[
                  form.selectedWeekday as Weekday
                ] || []
              )
                .filter((time) => !occupiedTimes.includes(time))
                .filter((time) => !isTimeInPast(time, form.selectedDate))
                .sort((a, b) => a.localeCompare(b))
                .map((time) => (
                  <SelectItem key={time} value={time}>
                    {time}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          {(
            professionalData?.available_days?.[
              form.selectedWeekday as Weekday
            ] || []
          )
            .filter((time) => !occupiedTimes.includes(time))
            .filter((time) => !isTimeInPast(time, form.selectedDate)).length ===
            0 && (
            <p className="text-sm text-red-500 mt-2">
              {occupiedTimes.length > 0
                ? "Data indisponível. Por favor, escolha outra data."
                : "Não há horários disponíveis para esta data."}
            </p>
          )}
        </div>
      )}

      {!isReschedule && (
        <>
          <div className="space-y-2">
            <Label htmlFor="client_name">Seu nome</Label>
            <Input
              id="client_name"
              name="client_name"
              type="text"
              value={form.clientName}
              onChange={(e) => handleChange("clientName", e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="client_phone">Telefone</Label>
            <Input
              id="client_phone"
              type="text"
              value={form.clientPhone}
              onChange={(e) => handlePhoneChange(e.target.value)}
              placeholder="(11) 99999-9999"
              maxLength={15}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason">Motivo</Label>
            <Input
              id="reason"
              name="reason"
              type="text"
              value={form.reason}
              onChange={(e) => handleChange("reason", e.target.value)}
              placeholder="Ex: barba e cabelo"
            />
          </div>
        </>
      )}

      <Button
        disabled={
          isPending ||
          (isReschedule
            ? !form.appointmentId || !form.selectedTime
            : !form.clientPhone || !form.reason)
        }
        type="submit"
        className="w-full"
      >
        {isPending && <Loader className="animate-spin" />}
        {isReschedule ? "Confirmar reagendamento" : "Confirmar agendamento"}
      </Button>

      {state?.error && (
        <p className="text-red-500 text-sm mt-2">{state.error}</p>
      )}
    </form>
  );
}
