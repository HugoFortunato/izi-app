"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader } from "lucide-react";
import Cookies from "js-cookie";
import { toast } from "sonner";
import { format } from "date-fns";

import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { createActivity } from "@/app/(settings)/settings/actions";
import { Calendar } from "./ui/calendar";
import { privateCalendarClassNames } from "@/components/private/styles";
import { cn } from "@/lib/utils";
import {
  authErrorClass,
  authPrimaryButtonClass,
  authSecondaryButtonClass,
} from "@/components/auth/styles";

function getBusinessDaysUntilEndDate(endDate?: Date): Array<{
  display: string;
  value: string;
}> {
  if (!endDate) {
    return [];
  }

  const date = new Date();
  const result: Array<{ display: string; value: string }> = [];
  const limitDate = new Date(endDate);

  const weekDays = [
    "Domingo",
    "Segunda-feira",
    "Terça-feira",
    "Quarta-feira",
    "Quinta-feira",
    "Sexta-feira",
    "Sábado",
  ];

  while (date <= limitDate) {
    const dayOfWeek = date.getDay();
    if (dayOfWeek !== 0) {
      const day = String(date.getDate()).padStart(2, "0");
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const weekDayName = weekDays[dayOfWeek];
      const value = `${day}/${month}`;
      const display = `${day}/${month} - ${weekDayName}`;
      result.push({ display, value });
    }
    date.setDate(date.getDate() + 1);
  }

  return result;
}

const TIMES = [
  "08:00",
  "08:40",
  "09:20",
  "10:00",
  "10:40",
  "11:20",
  "12:00",
  "12:40",
  "13:20",
  "14:00",
  "14:40",
  "15:20",
  "16:00",
  "16:40",
  "17:20",
  "18:00",
  "18:40",
  "19:20",
  "20:00",
];

export type SupabaseUserResponse = {
  user: {
    email: string;
    user_metadata: {
      email: string;
      email_verified: boolean;
      phone_verified: boolean;
      sub: string;
      username: string;
    };
  };
};

type DayKey = string;
type AvailableDays = Partial<Record<DayKey, string[]>>;

const chipClass = (selected: boolean) =>
  cn(
    "rounded-full border text-sm shadow-none",
    selected
      ? "border-zinc-100 bg-zinc-100 text-zinc-950 hover:bg-white"
      : "border-white/15 bg-white/[0.04] text-zinc-200 hover:bg-white/10 hover:text-zinc-100"
  );

export default function SettingsForm({
  professionalData,
}: {
  professionalData: SupabaseUserResponse;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [availableDays, setAvailableDays] = useState<AvailableDays>({});
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [activeDay, setActiveDay] = useState<DayKey | null>(null);

  const AVAILABLE_DATES = getBusinessDaysUntilEndDate(endDate);
  const selectedDayKeys = Object.keys(availableDays);
  const currentDay = activeDay && availableDays[activeDay] ? activeDay : null;

  const handleEndDateSelect = (selectedDate?: Date) => {
    if (!selectedDate) {
      setEndDate(undefined);
      return;
    }

    const normalizedEndDate = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      23,
      59,
      59
    );

    const formattedEndDate = format(selectedDate, "dd/MM/yyyy");
    setEndDate(normalizedEndDate);

    toast.success("Último dia da agenda selecionado!", {
      description: `Até ${formattedEndDate}`,
    });
  };

  const addDay = (day: DayKey) => {
    setAvailableDays((prev) => ({
      ...prev,
      [day]: prev[day] || [],
    }));
    setActiveDay(day);
  };

  const removeDay = (day: DayKey) => {
    setAvailableDays((prev) => {
      const copy = { ...prev };
      delete copy[day];
      return copy;
    });
    setActiveDay((current) => (current === day ? null : current));
  };

  const toggleTime = (day: DayKey, time: string) => {
    setAvailableDays((prev) => {
      const times = prev[day] || [];
      const updated = times.includes(time)
        ? times.filter((t) => t !== time)
        : [...times, time];
      return { ...prev, [day]: updated };
    });
  };

  const replicateTimes = () => {
    if (!currentDay) return;
    const times = availableDays[currentDay] || [];
    if (times.length === 0) {
      toast.error("Escolha horários neste dia antes de replicar");
      return;
    }

    setAvailableDays((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((day) => {
        next[day] = [...times];
      });
      return next;
    });

    toast.success("Horários aplicados aos dias selecionados");
  };

  const handleSubmit = async () => {
    setError(null);

    const daysWithTimes = Object.entries(availableDays).filter(
      ([, times]) => times && times.length > 0
    );

    if (daysWithTimes.length === 0) {
      setError("Selecione pelo menos um dia e seus horários disponíveis");
      return;
    }

    startTransition(async () => {
      const activityResponse = await createActivity({
        name: professionalData.user.user_metadata.username,
        email: professionalData.user.email,
        available_days: availableDays as Record<string, string[]>,
      });

      if (activityResponse.success && activityResponse.data) {
        Cookies.set("activity-token", activityResponse.data.id);
        toast.success("Disponibilidade salva com sucesso!");
        router.push("/dashboard");
      } else {
        setError(activityResponse.error || "Erro ao salvar disponibilidade");
      }
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 pb-28">
      <div className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
          ~/setup#
        </p>
        <h1 className="mt-3 text-3xl font-medium tracking-tight text-zinc-100">
          Monte sua disponibilidade
        </h1>
        <p className="mt-2 max-w-xl text-zinc-400">
          Escolha até quando a agenda vale, marque os dias e os horários. O
          cliente só vê o que você liberar.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <section className="h-fit rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
            01 · até quando
          </p>
          <Label className="mt-3 block text-zinc-300">
            Último dia da agenda
          </Label>
          <div className="mt-3 flex justify-center">
            <Calendar
              fromDate={new Date()}
              selected={endDate}
              onSelect={handleEndDateSelect}
              className="text-zinc-100"
              classNames={privateCalendarClassNames}
            />
          </div>
          {endDate && (
            <button
              type="button"
              onClick={() => {
                setEndDate(undefined);
                setAvailableDays({});
                setActiveDay(null);
              }}
              className="mt-3 font-mono text-xs text-zinc-500 hover:text-zinc-200"
            >
              Trocar data final
            </button>
          )}
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
          {!endDate ? (
            <p className="text-sm text-zinc-500">
              Selecione o último dia no calendário para liberar os dias e
              horários.
            </p>
          ) : (
            <div className="space-y-8">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
                  02 · dias
                </p>
                <p className="mt-2 text-sm text-zinc-400">
                  Até {format(endDate, "dd/MM/yyyy")}. Toque nos dias em que
                  você atende.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {AVAILABLE_DATES.map((dayObj) => {
                    const selected = dayObj.value in availableDays;
                    return (
                      <Button
                        key={dayObj.value}
                        type="button"
                        size="sm"
                        className={chipClass(selected)}
                        onClick={() =>
                          selected
                            ? removeDay(dayObj.value)
                            : addDay(dayObj.value)
                        }
                      >
                        {dayObj.display}
                      </Button>
                    );
                  })}
                </div>
              </div>

              {selectedDayKeys.length > 0 && (
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
                    03 · horários
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedDayKeys.map((day) => (
                      <Button
                        key={day}
                        type="button"
                        size="sm"
                        className={chipClass(currentDay === day)}
                        onClick={() => setActiveDay(day)}
                      >
                        {day}
                        <span className="font-mono text-[10px] opacity-60">
                          {availableDays[day]?.length ?? 0}
                        </span>
                      </Button>
                    ))}
                  </div>

                  {currentDay ? (
                    <>
                      <p className="mt-4 text-sm text-zinc-400">
                        Horários para {currentDay}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {TIMES.map((time) => {
                          const selected =
                            availableDays[currentDay]?.includes(time);
                          return (
                            <Button
                              key={time}
                              type="button"
                              size="sm"
                              className={chipClass(Boolean(selected))}
                              onClick={() => toggleTime(currentDay, time)}
                            >
                              {time}
                            </Button>
                          );
                        })}
                      </div>
                      {selectedDayKeys.length > 1 && (
                        <Button
                          type="button"
                          className={cn(
                            "mt-4 w-auto px-4",
                            authSecondaryButtonClass
                          )}
                          onClick={replicateTimes}
                        >
                          Usar estes horários em todos os dias
                        </Button>
                      )}
                    </>
                  ) : (
                    <p className="mt-4 text-sm text-zinc-500">
                      Escolha um dia acima para marcar os horários.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      <input
        type="hidden"
        name="available_days"
        value={JSON.stringify(availableDays)}
      />

      {error && <div className={cn("mt-6", authErrorClass)}>{error}</div>}

      {endDate && (
        <div className="fixed inset-x-0 bottom-0 border-t border-white/5 bg-[#09090b]/90 px-4 py-4 backdrop-blur-md">
          <div className="mx-auto max-w-6xl">
            <Button
              type="button"
              onClick={handleSubmit}
              className={authPrimaryButtonClass}
              disabled={isPending}
            >
              {isPending && <Loader className="mr-2 animate-spin" />}
              Salvar disponibilidade
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
