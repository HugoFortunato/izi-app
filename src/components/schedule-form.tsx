"use client";

import { toast } from "sonner";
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
  type ScheduleState,
} from "@/app/(schedule)/schedule/[id]/actions";
import { cn } from "@/lib/utils";
import AuthShell from "@/components/auth/auth-shell";
import { PendingWave } from "@/components/pending-wave";
import {
  authErrorClass,
  authInputClass,
  authLabelClass,
  authPrimaryButtonClass,
} from "@/components/auth/styles";
import type { PublicService } from "@/lib/services";
import { ServiceMeta } from "@/components/service-meta";
import type { PublicTestimonial } from "@/lib/profile";
import PublicBusinessProfile from "@/components/public-business-profile";
import { privateCardClass } from "@/components/private/styles";
import {
  formatDurationMinutes,
  minutesToTime,
  timeToMinutes,
} from "@/lib/time-slots";
import {
  asDurationMinutes,
  canStartServiceAt,
  occupiedChipLabel,
  occupiedSlotSet,
  slotsCoveredByStart,
  type AppointmentBlock,
} from "@/lib/slot-occupancy";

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
  photo_url?: string | null;
  instagram?: string | null;
  address?: string | null;
  whatsapp_phone?: string | null;
}

export default function ScheduleForm({
  professionalId,
  professionalData,
  mode = "create",
  initialAppointmentId = "",
  services = [],
  rescheduleDurationMinutes = null,
  testimonials = [],
}: {
  professionalId: string;
  professionalData: ProfessionalData;
  mode?: "create" | "reschedule";
  initialAppointmentId?: string;
  services?: PublicService[];
  rescheduleDurationMinutes?: number | null;
  testimonials?: PublicTestimonial[];
}) {
  const router = useRouter();
  const isReschedule = mode === "reschedule";
  const hasServices = services.length > 0;
  const showServiceStep = hasServices && !isReschedule;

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
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [blocks, setBlocks] = useState<AppointmentBlock[]>([]);
  const [state, formAction, isPending] = useActionState<
    ScheduleState,
    FormData
  >(isReschedule ? doReschedule : doSchedule, {
    success: false,
    error: "",
  });

  const selectedService = services.find(
    (service) => service.id === selectedServiceId
  );
  const durationMinutes = asDurationMinutes(
    isReschedule
      ? rescheduleDurationMinutes
      : (selectedService?.duration_minutes ?? null)
  );
  const serviceReady = !showServiceStep || Boolean(selectedServiceId);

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
      if (hasServices) {
        const { data, error } = await supabase.rpc("get_appointment_blocks", {
          p_professional_id: professionalId,
          p_date: date,
        });

        if (error) {
          console.error("Erro ao buscar horários ocupados:", error.message);
          return;
        }

        const rows = (data ?? []) as {
          start_time: string;
          duration_minutes: number | null;
          service_id?: string | null;
        }[];

        setBlocks(
          rows.map((row) => ({
            time: row.start_time,
            durationMinutes:
              asDurationMinutes(row.duration_minutes) ??
              asDurationMinutes(
                services.find((service) => service.id === row.service_id)
                  ?.duration_minutes
              ),
          }))
        );
        return;
      }

      const { data, error } = await supabase.rpc("get_appointment_slots", {
        p_professional_id: professionalId,
        p_date: date,
      });

      if (error) {
        console.error("Erro ao buscar horários ocupados:", error.message);
        return;
      }

      const rows = (data ?? []) as { slot_time: string }[];
      setBlocks(
        rows.map((appointment) => ({
          time: appointment.slot_time,
          durationMinutes: null,
        }))
      );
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
        toast.success("Reagendamento confirmado!", {
          description: `Novo horário: ${form.selectedDate} às ${form.selectedTime}`,
          duration: 5000,
        });
      } else {
        toast.success("Agendamento realizado com sucesso!", {
          description: `Seu agendamento foi confirmado para ${form.selectedDate} às ${form.selectedTime}`,
          duration: 5000,
        });
      }

      const appointmentId = String(state.appointmentId ?? "");

      // The confirmation page builds the WhatsApp link and opens it, since
      // window.open here is blocked on mobile (not a direct tap).
      const params = new URLSearchParams({
        appointmentId,
        date: form.selectedDate,
        time: form.selectedTime,
        weekday: form.selectedWeekday,
      });

      if (isReschedule) {
        params.set("mode", "reschedule");

        if (state.previousDate && state.previousTime) {
          params.set("prevDate", state.previousDate);
          params.set("prevTime", state.previousTime);
        }
      }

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
      setSelectedServiceId("");
      setBlocks([]);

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

  const dayGrid = (
    professionalData?.available_days?.[form.selectedWeekday as Weekday] || []
  ).slice();

  const occupied = occupiedSlotSet(dayGrid, blocks);
  const reservedPreview =
    form.selectedTime && durationMinutes && durationMinutes > 0
      ? new Set(
          slotsCoveredByStart(form.selectedTime, durationMinutes, dayGrid)
        )
      : new Set<string>();
  const reservedUntil =
    form.selectedTime && durationMinutes && durationMinutes > 0
      ? minutesToTime(timeToMinutes(form.selectedTime) + durationMinutes)
      : null;
  const visibleTimes = dayGrid
    .filter((time) => !isTimeInPast(time, form.selectedDate))
    .sort((a, b) => a.localeCompare(b));

  const availableTimes = hasServices
    ? visibleTimes
    : visibleTimes.filter((time) => !occupied.has(time));

  const chipClass = (selected: boolean) =>
    cn(
      "rounded-full border text-sm shadow-none",
      selected
        ? "border-zinc-100 bg-zinc-100 text-zinc-950 hover:bg-white"
        : "border-white/15 bg-white/[0.04] text-zinc-200 hover:bg-white/10 hover:text-zinc-100"
    );

  const timeChipStatus = (time: string) => {
    if (!hasServices) {
      return "free" as const;
    }

    if (occupied.has(time)) {
      return "occupied" as const;
    }

    if (
      durationMinutes &&
      durationMinutes > 0 &&
      !canStartServiceAt(time, durationMinutes, dayGrid, occupied)
    ) {
      return "blocked" as const;
    }

    return "free" as const;
  };

  const professionalName = professionalData?.name || "o profissional";
  const hasProfile = Boolean(
    professionalData.photo_url ||
    professionalData.address ||
    professionalData.instagram ||
    professionalData.whatsapp_phone ||
    testimonials[0] ||
    hasServices
  );
  const dayStep = showServiceStep ? "02" : "01";
  const timeStep = showServiceStep ? "03" : "02";
  const dataStep = showServiceStep ? "04" : "03";
  const occupiedVisibleCount = visibleTimes.filter((time) =>
    occupied.has(time)
  ).length;

  const canSubmit = isReschedule
    ? Boolean(form.appointmentId && form.selectedTime && form.selectedDate)
    : Boolean(
        form.clientPhone &&
        form.selectedTime &&
        form.selectedDate &&
        (hasServices ? selectedServiceId : form.reason)
      );

  return (
    <AuthShell
      kicker={isReschedule ? "agenda · reagendar" : "agenda · agendar"}
      title={isReschedule ? "Novo horário." : "Escolha seu horário."}
      description={
        isReschedule
          ? `Escolha o novo dia e horário com ${professionalName}.`
          : hasServices
            ? `Agendamento com ${professionalName}. Escolha o serviço, o dia e o horário.`
            : `Agendamento com ${professionalName}. Selecione o dia, o horário e deixe seu contato.`
      }
      align="start"
      wide
      wideMax="2xl"
      showAsideVisual={false}
      asideExtra={
        hasProfile ? (
          <PublicBusinessProfile
            name={professionalName}
            photoUrl={professionalData.photo_url}
            address={professionalData.address}
            instagram={professionalData.instagram}
            whatsappPhone={professionalData.whatsapp_phone}
            testimonials={testimonials}
            services={services}
            variant="featured"
          />
        ) : null
      }
    >
      <form action={formAction} className="space-y-5">
        <div className="lg:hidden">
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
            {isReschedule ? "agenda · reagendar" : "agenda · agendar"}
          </p>
          <h2 className="mt-2 text-xl font-medium tracking-tight text-zinc-100">
            {isReschedule ? "Reagendar" : "Agendar"} com {professionalName}
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            {isReschedule
              ? "Escolha o novo dia e horário."
              : hasServices
                ? "Escolha o serviço, o dia e o horário."
                : "Escolha o dia, o horário e deixe seu contato."}
          </p>
        </div>

        <div className="hidden lg:block">
          <h2 className="text-2xl font-medium tracking-tight text-zinc-100">
            {isReschedule ? "Reagendar" : "Agendar"}
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            {isReschedule
              ? "Confirme o novo dia e o horário."
              : hasServices
                ? "Escolha o serviço e confirme o horário."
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
        {hasServices && !isReschedule && (
          <>
            <input type="hidden" name="service_id" value={selectedServiceId} />
            <input
              type="hidden"
              name="reason"
              value={selectedService?.name ?? ""}
            />
            <input
              type="hidden"
              name="duration_minutes"
              value={durationMinutes ?? ""}
            />
          </>
        )}

        <div className="lg:hidden">
          <PublicBusinessProfile
            name={professionalName}
            photoUrl={professionalData.photo_url}
            address={professionalData.address}
            instagram={professionalData.instagram}
            whatsappPhone={professionalData.whatsapp_phone}
            testimonials={testimonials}
            services={services}
            variant="compact"
          />
        </div>

        {isReschedule && (
          <section className={cn(privateCardClass, "p-5")}>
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

        {showServiceStep && (
          <section className={cn(privateCardClass, "p-5")}>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
              01 · serviço
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {services.map((service) => {
                const selected = selectedServiceId === service.id;

                return (
                  <Button
                    key={service.id}
                    type="button"
                    size="sm"
                    className={cn(
                      chipClass(selected),
                      "h-auto max-w-full min-h-8 whitespace-normal py-1.5"
                    )}
                    onClick={() => {
                      setSelectedServiceId(service.id);
                      handleChange("selectedTime", "");
                    }}
                  >
                    {service.name}
                    <ServiceMeta
                      durationMinutes={service.duration_minutes}
                      priceCents={service.price_cents}
                      onLight={selected}
                    />
                  </Button>
                );
              })}
            </div>
          </section>
        )}

        {serviceReady && (
          <section className={cn(privateCardClass, "p-5")}>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
              {dayStep} · dia
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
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
        )}

        {serviceReady && form.selectedWeekday && (
          <section className={cn(privateCardClass, "p-5")}>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
              {timeStep} · horário
            </p>
            {durationMinutes && durationMinutes > 0 ? (
              <p className="mt-2 text-sm text-zinc-400">
                {reservedUntil
                  ? `Este serviço reserva ${formatDurationMinutes(durationMinutes)}, das ${form.selectedTime} às ${reservedUntil}.`
                  : `Este serviço reserva ${formatDurationMinutes(durationMinutes)} a partir do horário escolhido.`}
              </p>
            ) : null}
            {availableTimes.length === 0 ? (
              <p className="mt-4 text-sm text-red-300">
                {occupiedVisibleCount > 0
                  ? "Data indisponível. Por favor, escolha outra data."
                  : "Não há horários disponíveis para esta data."}
              </p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {availableTimes.map((time) => {
                  const status = timeChipStatus(time);
                  const selected = form.selectedTime === time;

                  if (status === "occupied") {
                    const occupiedChip = occupiedChipLabel(
                      time,
                      availableTimes,
                      blocks,
                      occupied
                    );

                    if (occupiedChip === "skip" || !occupiedChip) {
                      return null;
                    }

                    return (
                      <Button
                        key={time}
                        type="button"
                        size="sm"
                        disabled
                        aria-label={occupiedChip.aria}
                        className="rounded-full border border-red-400/40 bg-red-400/15 text-sm text-red-200 shadow-none disabled:opacity-100"
                      >
                        {occupiedChip.label}
                      </Button>
                    );
                  }

                  if (reservedPreview.has(time) && !selected) {
                    const canStartHere = status === "free";

                    return (
                      <Button
                        key={time}
                        type="button"
                        size="sm"
                        disabled={!canStartHere}
                        aria-label={
                          canStartHere
                            ? `${time}, reservado neste horário`
                            : `${time}, fim da reserva`
                        }
                        className="rounded-full border border-amber-200/40 bg-amber-400/15 text-sm text-amber-100 shadow-none hover:bg-amber-400/20 disabled:opacity-100"
                        onClick={
                          canStartHere
                            ? () => handleChange("selectedTime", time)
                            : undefined
                        }
                      >
                        {time}
                      </Button>
                    );
                  }

                  if (status === "blocked") {
                    return (
                      <Button
                        key={time}
                        type="button"
                        size="sm"
                        disabled
                        aria-label={`${time} não cabe neste horário`}
                        className="rounded-full border border-white/10 bg-white/[0.03] text-sm text-zinc-500 shadow-none opacity-40 disabled:opacity-40"
                      >
                        {time}
                      </Button>
                    );
                  }

                  return (
                    <Button
                      key={time}
                      type="button"
                      size="sm"
                      className={chipClass(selected)}
                      onClick={() => handleChange("selectedTime", time)}
                    >
                      {time}
                    </Button>
                  );
                })}
              </div>
            )}
            {hasServices && availableTimes.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                <li className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full border border-white/15 bg-white/10" />
                  Livre
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full border border-red-400/40 bg-red-400/30" />
                  Ocupado
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full border border-white/10 bg-white/5 opacity-40" />
                  Não cabe neste horário
                </li>
                <li className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full border border-amber-200/40 bg-amber-400/30" />
                  Reservado neste horário
                </li>
              </ul>
            )}
          </section>
        )}

        {!isReschedule && (
          <section className={cn(privateCardClass, "space-y-3 p-5")}>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
              {dataStep} · seus dados
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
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
            </div>

            {!hasServices && (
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
            )}
          </section>
        )}

        <Button
          disabled={isPending || !canSubmit}
          type="submit"
          className={cn(
            authPrimaryButtonClass,
            "relative overflow-hidden",
            isPending && "disabled:opacity-100"
          )}
        >
          {isPending ? <PendingWave /> : null}
          <span className="relative z-10">
            {isReschedule ? "Confirmar reagendamento" : "Confirmar agendamento"}
          </span>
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
