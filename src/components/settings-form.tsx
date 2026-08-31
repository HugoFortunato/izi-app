"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader } from "lucide-react";
import Cookies from "js-cookie";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  getBusinessDaysInRange,
  normalizeCalendarDate,
  sortCalendarDates,
  sortDayKeys,
  toCalendarDayOption,
} from "@/lib/calendar-dates";
import type { AvailableDays as PublishedDays } from "@/lib/available-days";

import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createActivity } from "@/app/(settings)/settings/actions";
import { Calendar, CalendarMultiple } from "./ui/calendar";
import { privateCalendarClassNames } from "@/components/private/styles";
import { cn } from "@/lib/utils";
import {
  authErrorClass,
  authLabelClass,
  authPrimaryButtonClass,
  authSecondaryButtonClass,
} from "@/components/auth/styles";
import {
  buildWorkdayTimeOptions,
  DEFAULT_START_STEP,
  DEFAULT_SLOT_INTERVAL,
  DEFAULT_WORKDAY_END,
  DEFAULT_WORKDAY_START,
  generateTimeSlots,
  SLOT_INTERVAL_OPTIONS,
  snapToClosestOption,
  START_STEP_OPTIONS,
} from "@/lib/time-slots";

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
type SelectionMode = "range" | "days";

const chipClass = (selected: boolean) =>
  cn(
    "rounded-full border text-sm shadow-none",
    selected
      ? "border-zinc-100 bg-zinc-100 text-zinc-950 hover:bg-white"
      : "border-white/15 bg-transparent text-zinc-500 hover:bg-white/10 hover:text-zinc-100"
  );

const workdaySelectTriggerClass =
  "mt-1 h-11 w-full rounded-xl border-white/10 bg-white/[0.04] text-zinc-100 shadow-none focus:ring-white/15";

const workdaySelectContentClass = "border-white/10 bg-[#09090b] text-zinc-100";

const workdaySelectItemClass =
  "cursor-pointer focus:bg-white/10 focus:text-zinc-100";

export default function SettingsForm({
  professionalData,
  publishedDays = {},
}: {
  professionalData: SupabaseUserResponse;
  publishedDays?: PublishedDays;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [availableDays, setAvailableDays] = useState<AvailableDays>({});
  const [removedDays, setRemovedDays] = useState<string[]>([]);
  const [selectionMode, setSelectionMode] = useState<SelectionMode>("range");
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [pickedDates, setPickedDates] = useState<Date[]>([]);
  const [activeDay, setActiveDay] = useState<DayKey | null>(null);
  const [workdayStart, setWorkdayStart] = useState(DEFAULT_WORKDAY_START);
  const [workdayEnd, setWorkdayEnd] = useState(DEFAULT_WORKDAY_END);
  const [slotInterval, setSlotInterval] = useState(DEFAULT_SLOT_INTERVAL);
  const [startStep, setStartStep] = useState(DEFAULT_START_STEP);

  const workdayTimeOptions = buildWorkdayTimeOptions(startStep);
  const isRangeMode = selectionMode === "range";
  const hasPeriod = isRangeMode
    ? Boolean(startDate && endDate)
    : pickedDates.length > 0;

  const AVAILABLE_DATES = isRangeMode
    ? getBusinessDaysInRange(startDate, endDate)
    : pickedDates.map(toCalendarDayOption);
  const selectedDayKeys = Object.keys(availableDays);
  const currentDay = activeDay && availableDays[activeDay] ? activeDay : null;

  // Days already live on the public link, minus the ones being unpublished now.
  const keptPublishedDays = sortDayKeys(
    Object.keys(publishedDays).filter((day) => !removedDays.includes(day))
  );
  const hasChanges = selectedDayKeys.length > 0 || removedDays.length > 0;

  const generatedSlots = generateTimeSlots(
    workdayStart,
    workdayEnd,
    slotInterval
  );

  const applySlotsToDay = (day: DayKey, slots: string[]) => {
    setAvailableDays((prev) => ({
      ...prev,
      [day]: [...slots],
    }));
  };

  const keepDaysInRange = (rangeStart?: Date, rangeEnd?: Date) => {
    const validDayKeys = new Set(
      getBusinessDaysInRange(rangeStart, rangeEnd).map((day) => day.value)
    );

    setAvailableDays((prev) =>
      Object.fromEntries(
        Object.entries(prev).filter(([key]) => validDayKeys.has(key))
      )
    );
    setActiveDay((current) =>
      current && validDayKeys.has(current) ? current : null
    );
  };

  const handleSelectionModeChange = (mode: SelectionMode) => {
    if (mode === selectionMode) {
      return;
    }

    setSelectionMode(mode);
    setStartDate(undefined);
    setEndDate(undefined);
    setPickedDates([]);
    setAvailableDays({});
    setActiveDay(null);
  };

  const handlePickedDatesSelect = (dates?: Date[]) => {
    const normalized = sortCalendarDates(
      (dates ?? []).map(normalizeCalendarDate)
    );
    const validDayKeys = new Set(
      normalized.map((day) => toCalendarDayOption(day).value)
    );

    setPickedDates(normalized);
    setAvailableDays((prev) => {
      const next: AvailableDays = {};

      validDayKeys.forEach((key) => {
        next[key] = prev[key] ?? [...generatedSlots];
      });

      return next;
    });
    setActiveDay((current) =>
      current && validDayKeys.has(current) ? current : null
    );
  };

  const handleStartDateSelect = (selectedDate?: Date) => {
    if (!selectedDate) {
      setStartDate(undefined);
      keepDaysInRange(undefined, endDate);
      return;
    }

    const normalizedStartDate = normalizeCalendarDate(selectedDate);
    const nextEndDate =
      endDate && endDate < normalizedStartDate ? undefined : endDate;

    setStartDate(normalizedStartDate);
    setEndDate(nextEndDate);
    keepDaysInRange(normalizedStartDate, nextEndDate);

    toast.success("Primeiro dia da agenda selecionado!", {
      description: `A partir de ${format(normalizedStartDate, "dd/MM/yyyy")}`,
    });
  };

  const handleEndDateSelect = (selectedDate?: Date) => {
    if (!selectedDate) {
      setEndDate(undefined);
      keepDaysInRange(startDate, undefined);
      return;
    }

    const normalizedEndDate = normalizeCalendarDate(selectedDate);

    setEndDate(normalizedEndDate);
    keepDaysInRange(startDate, normalizedEndDate);

    toast.success("Último dia da agenda selecionado!", {
      description: `Até ${format(normalizedEndDate, "dd/MM/yyyy")}`,
    });
  };

  const addDay = (day: DayKey) => {
    setAvailableDays((prev) => ({
      ...prev,
      [day]: prev[day] || [...generatedSlots],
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

  const togglePublishedDay = (day: DayKey) => {
    setRemovedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const togglePublishedDaysAll = () => {
    setRemovedDays((prev) =>
      prev.length === Object.keys(publishedDays).length
        ? []
        : Object.keys(publishedDays)
    );
  };

  const toggleTime = (day: DayKey, time: string) => {
    setAvailableDays((prev) => {
      const times = prev[day] || [];
      const updated = times.includes(time)
        ? times.filter((t) => t !== time)
        : [...times, time].sort();
      return { ...prev, [day]: updated };
    });
  };

  const regenerateCurrentDay = () => {
    if (!currentDay) return;

    if (generatedSlots.length === 0) {
      toast.error("Ajuste início, fim e intervalo para gerar horários.");
      return;
    }

    applySlotsToDay(currentDay, generatedSlots);
    toast.success("Horários gerados para este dia");
  };

  const handleWorkdayChange = (
    field: "start" | "end" | "interval" | "startStep",
    value: string
  ) => {
    if (field === "start") setWorkdayStart(value);
    if (field === "end") setWorkdayEnd(value);
    if (field === "interval") setSlotInterval(Number(value));

    if (field === "startStep") {
      const nextStep = Number(value);
      const nextOptions = buildWorkdayTimeOptions(nextStep);

      setStartStep(nextStep);
      setWorkdayStart((current) => snapToClosestOption(current, nextOptions));
      setWorkdayEnd((current) => snapToClosestOption(current, nextOptions));
    }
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

    if (daysWithTimes.length === 0 && removedDays.length === 0) {
      setError("Selecione pelo menos um dia e seus horários disponíveis");
      return;
    }

    startTransition(async () => {
      const normalizedDays = Object.fromEntries(
        Object.entries(availableDays).map(([day, times]) => [
          day,
          (times ?? []).filter((time) => generatedSlots.includes(time)),
        ])
      ) as Record<string, string[]>;

      const activityResponse = await createActivity({
        name: professionalData.user.user_metadata.username,
        email: professionalData.user.email,
        available_days: normalizedDays,
        removed_days: removedDays,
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
          Escolha o período da agenda, marque os dias, defina a jornada e o
          intervalo entre atendimentos. O cliente só vê o que você liberar.
        </p>
      </div>

      {Object.keys(publishedDays).length > 0 && (
        <section className="mb-6 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
            já na agenda
          </p>
          <p className="mt-2 text-sm text-zinc-400">
            Estes dias continuam publicados. O que você montar abaixo é somado a
            eles.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {sortDayKeys(Object.keys(publishedDays)).map((day) => {
              const removed = removedDays.includes(day);
              return (
                <Button
                  key={day}
                  type="button"
                  size="sm"
                  className={chipClass(!removed)}
                  onClick={() => togglePublishedDay(day)}
                  title={
                    removed
                      ? "Toque para manter este dia na agenda"
                      : "Toque para tirar este dia da agenda"
                  }
                >
                  {removed ? null : <Check className="size-3.5" />}
                  {day}
                  <span className="font-mono text-[10px] opacity-60">
                    {publishedDays[day].length}
                  </span>
                </Button>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-zinc-500">
            {removedDays.length === 0
              ? `${keptPublishedDays.length} dia${keptPublishedDays.length === 1 ? "" : "s"} publicado${keptPublishedDays.length === 1 ? "" : "s"}. Toque em um dia para tirá-lo da agenda.`
              : `${removedDays.length} dia${removedDays.length === 1 ? " sairá" : "s sairão"} da agenda ao salvar.`}
          </p>
          <button
            type="button"
            onClick={togglePublishedDaysAll}
            className="mt-3 font-mono text-xs text-zinc-500 hover:text-zinc-200"
          >
            {keptPublishedDays.length === 0
              ? "Manter agenda publicada"
              : "Limpar agenda publicada"}
          </button>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <section className="h-fit rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
            01 · período
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              className={chipClass(isRangeMode)}
              onClick={() => handleSelectionModeChange("range")}
            >
              Primeiro e último dia
            </Button>
            <Button
              type="button"
              size="sm"
              className={chipClass(!isRangeMode)}
              onClick={() => handleSelectionModeChange("days")}
            >
              Dia a dia
            </Button>
          </div>

          {isRangeMode ? (
            <>
              <Label className="mt-4 block text-zinc-300">
                Primeiro dia da agenda
              </Label>
              <div className="mt-3 flex justify-center">
                <Calendar
                  fromDate={new Date()}
                  selected={startDate}
                  onSelect={handleStartDateSelect}
                  className="text-zinc-100"
                  classNames={privateCalendarClassNames}
                />
              </div>

              {startDate && (
                <>
                  <Label className="mt-5 block text-zinc-300">
                    Último dia da agenda
                  </Label>
                  <div className="mt-3 flex justify-center">
                    <Calendar
                      fromDate={startDate}
                      defaultMonth={startDate}
                      selected={endDate}
                      onSelect={handleEndDateSelect}
                      className="text-zinc-100"
                      classNames={privateCalendarClassNames}
                    />
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <Label className="mt-4 block text-zinc-300">
                Dias em que você atende
              </Label>
              <p className="mt-1 text-xs text-zinc-500">
                Toque em cada data que entra na agenda. Toque de novo para
                remover.
              </p>
              <div className="mt-3 flex justify-center">
                <CalendarMultiple
                  fromDate={new Date()}
                  selected={pickedDates}
                  onSelect={handlePickedDatesSelect}
                  className="text-zinc-100"
                  classNames={privateCalendarClassNames}
                />
              </div>
            </>
          )}

          {hasPeriod && (
            <button
              type="button"
              onClick={() => {
                setStartDate(undefined);
                setEndDate(undefined);
                setPickedDates([]);
                setAvailableDays({});
                setActiveDay(null);
              }}
              className="mt-3 font-mono text-xs text-zinc-500 hover:text-zinc-200"
            >
              Limpar seleção
            </button>
          )}
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
          {!hasPeriod ? (
            <p className="text-sm text-zinc-500">
              {isRangeMode
                ? "Selecione o primeiro e o último dia da agenda para liberar os dias e horários."
                : "Escolha no calendário os dias em que você atende para liberar os horários."}
            </p>
          ) : (
            <div className="space-y-8">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
                  02 · dias
                </p>
                <p className="mt-2 text-sm text-zinc-400">
                  {isRangeMode && startDate && endDate
                    ? `De ${format(startDate, "dd/MM/yyyy")} até ${format(
                        endDate,
                        "dd/MM/yyyy"
                      )}. Toque nos dias em que você atende.`
                    : "Dias escolhidos no calendário. Toque para ativar ou desativar cada um."}
                </p>
                <p className="mt-2 text-xs text-zinc-500">
                  Um dia só entra na agenda quando ficar claro com o ícone de
                  check. Dias marcados como “na agenda” já estão publicados, e
                  selecioná-los aqui troca os horários deles.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {AVAILABLE_DATES.map((dayObj) => {
                    const selected = dayObj.value in availableDays;
                    const alreadyPublished =
                      keptPublishedDays.includes(dayObj.value) && !selected;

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
                        title={
                          alreadyPublished
                            ? "Este dia já está na agenda. Selecionar aqui substitui os horários dele."
                            : undefined
                        }
                      >
                        {selected ? (
                          <Check className="size-3.5" aria-hidden="true" />
                        ) : null}
                        {dayObj.display}
                        {alreadyPublished ? (
                          <span className="font-mono text-[10px] opacity-60">
                            na agenda
                          </span>
                        ) : null}
                      </Button>
                    );
                  })}
                </div>
                <p className="mt-3 text-xs text-zinc-500">
                  {selectedDayKeys.length === 0
                    ? "Nenhum dia selecionado ainda."
                    : `${selectedDayKeys.length} dia${
                        selectedDayKeys.length === 1 ? "" : "s"
                      } selecionado${selectedDayKeys.length === 1 ? "" : "s"}.`}
                </p>
              </div>

              {selectedDayKeys.length > 0 && (
                <div className="space-y-6">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
                      03 · jornada
                    </p>
                    <p className="mt-2 text-sm text-zinc-400">
                      Início e fim do dia de trabalho, e quanto dura cada
                      atendimento. Os horários são gerados nessa janela.
                    </p>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <Label className={authLabelClass}>Início</Label>
                        <Select
                          value={workdayStart}
                          onValueChange={(value) =>
                            handleWorkdayChange("start", value)
                          }
                        >
                          <SelectTrigger className={workdaySelectTriggerClass}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className={workdaySelectContentClass}>
                            {workdayTimeOptions.map((time) => (
                              <SelectItem
                                key={time}
                                value={time}
                                className={workdaySelectItemClass}
                              >
                                {time}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className={authLabelClass}>Fim</Label>
                        <Select
                          value={workdayEnd}
                          onValueChange={(value) =>
                            handleWorkdayChange("end", value)
                          }
                        >
                          <SelectTrigger className={workdaySelectTriggerClass}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className={workdaySelectContentClass}>
                            {workdayTimeOptions.map((time) => (
                              <SelectItem
                                key={time}
                                value={time}
                                className={workdaySelectItemClass}
                              >
                                {time}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className={authLabelClass}>Intervalo</Label>
                        <Select
                          value={String(slotInterval)}
                          onValueChange={(value) =>
                            handleWorkdayChange("interval", value)
                          }
                        >
                          <SelectTrigger className={workdaySelectTriggerClass}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className={workdaySelectContentClass}>
                            {SLOT_INTERVAL_OPTIONS.map((option) => (
                              <SelectItem
                                key={option.value}
                                value={String(option.value)}
                                className={workdaySelectItemClass}
                              >
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className={authLabelClass}>
                          Intervalo de início
                        </Label>
                        <Select
                          value={String(startStep)}
                          onValueChange={(value) =>
                            handleWorkdayChange("startStep", value)
                          }
                        >
                          <SelectTrigger className={workdaySelectTriggerClass}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className={workdaySelectContentClass}>
                            {START_STEP_OPTIONS.map((option) => (
                              <SelectItem
                                key={option.value}
                                value={String(option.value)}
                                className={workdaySelectItemClass}
                              >
                                {option.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    {generatedSlots.length === 0 ? (
                      <p className="mt-3 font-mono text-xs text-amber-200/90">
                        O fim precisa ser depois do início, com intervalo que
                        caiba na jornada.
                      </p>
                    ) : (
                      <p className="mt-3 font-mono text-xs text-zinc-500">
                        {generatedSlots.length} horário
                        {generatedSlots.length === 1 ? "" : "s"} ·{" "}
                        {generatedSlots[0]} →{" "}
                        {generatedSlots[generatedSlots.length - 1]}
                      </p>
                    )}
                  </div>

                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
                      04 · horários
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
                            {
                              (availableDays[day] ?? []).filter((time) =>
                                generatedSlots.includes(time)
                              ).length
                            }
                          </span>
                        </Button>
                      ))}
                    </div>

                    {currentDay ? (
                      <>
                        <p className="mt-4 text-sm text-zinc-400">
                          Horários para {currentDay}. Desmarque o que não quiser
                          atender.
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {generatedSlots.map((time) => {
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
                        <div className="mt-4 flex flex-wrap gap-2">
                          <Button
                            type="button"
                            className={cn(
                              "w-auto px-4",
                              authSecondaryButtonClass
                            )}
                            onClick={regenerateCurrentDay}
                            disabled={generatedSlots.length === 0}
                          >
                            Gerar horários neste dia
                          </Button>
                          {selectedDayKeys.length > 1 && (
                            <Button
                              type="button"
                              className={cn(
                                "w-auto px-4",
                                authSecondaryButtonClass
                              )}
                              onClick={replicateTimes}
                            >
                              Usar estes horários em todos os dias
                            </Button>
                          )}
                        </div>
                      </>
                    ) : (
                      <p className="mt-4 text-sm text-zinc-500">
                        Escolha um dia acima para marcar os horários.
                      </p>
                    )}
                  </div>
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

      {(hasPeriod || hasChanges) && (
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
