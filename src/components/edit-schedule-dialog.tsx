"use client";

import React, { useState, useTransition } from "react";
import { Loader, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { editScheduleSlots } from "@/app/(private)/availability/actions";

const weekDays = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];

function getWeekDayLabel(dateStr: string): string {
  const [dayStr, monthStr] = dateStr.split("/");
  const now = new Date();
  const year = now.getFullYear();
  const month = Number(monthStr) - 1;
  const day = Number(dayStr);

  const targetMonth = month < now.getMonth() ? month : month;
  const date = new Date(year, targetMonth, day);
  return weekDays[date.getDay()];
}

function getTimesInRange(
  allTimes: string[],
  start: string,
  end: string
): string[] {
  const startIdx = allTimes.indexOf(start);
  const endIdx = allTimes.indexOf(end);
  if (startIdx === -1 || endIdx === -1 || startIdx > endIdx) return [];
  return allTimes.slice(startIdx, endIdx + 1);
}

type Step = "choose" | "configure";
type Action = "add" | "remove";

interface EditScheduleDialogProps {
  availableDays: Record<string, string[]> | string | null;
}

function asAvailableDays(
  raw: Record<string, string[]> | string | null | undefined
): Record<string, string[]> {
  if (!raw) return {};

  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, string[]>;
  } catch {
    return {};
  }
}

export default function EditScheduleDialog({
  availableDays,
}: EditScheduleDialogProps) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("choose");
  const [action, setAction] = useState<Action | null>(null);
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [startTime, setStartTime] = useState<string>("");
  const [endTime, setEndTime] = useState<string>("");
  const [isPending, startTransition] = useTransition();
  const days = asAvailableDays(availableDays);

  const sortedDates = Object.keys(days)
    .filter(
      (date) =>
        Array.isArray(days[date]) && days[date].length > 0
    )
    .sort((a, b) => {
      const [dayA, monthA] = a.split("/").map(Number);
      const [dayB, monthB] = b.split("/").map(Number);
      if (monthA !== monthB) return monthA - monthB;
      return dayA - dayB;
    });

  const resetState = () => {
    setStep("choose");
    setAction(null);
    setSelectedDates([]);
    setStartTime("");
    setEndTime("");
  };

  const handleOpenChange = (value: boolean) => {
    setOpen(value);
    if (!value) resetState();
  };

  const handleActionSelect = (selectedAction: Action) => {
    setAction(selectedAction);
    setStep("configure");
  };

  const toggleDate = (date: string) => {
    setSelectedDates((prev) =>
      prev.includes(date) ? prev.filter((d) => d !== date) : [...prev, date]
    );
  };

  const selectedDayTimes = selectedDates[0]
    ? (days[selectedDates[0]] ?? [])
    : [];

  const handleUpdate = () => {
    if (selectedDates.length === 0) {
      toast.error("Selecione pelo menos uma data para continuar");
      return;
    }

    if (!startTime) {
      toast.error("Informe o horário");
      return;
    }

    let timesToSend: string[];

    if (action === "add") {
      timesToSend = [startTime];
    } else {
      if (!endTime) {
        toast.error("Selecione o horário de fim");
        return;
      }

      if (selectedDayTimes.length === 0) {
        toast.error("Essa data não possui horários cadastrados");
        return;
      }

      if (
        selectedDayTimes.indexOf(startTime) >
        selectedDayTimes.indexOf(endTime)
      ) {
        toast.error("O horário de início deve ser anterior ao horário de fim");
        return;
      }

      timesToSend = getTimesInRange(selectedDayTimes, startTime, endTime);

      if (timesToSend.length === 0) {
        toast.error("Intervalo de horários inválido");
        return;
      }
    }

    startTransition(async () => {
      const result = await editScheduleSlots(
        selectedDates,
        timesToSend,
        action!
      );

      if (result.success) {
        const actionLabel = action === "add" ? "adicionados" : "removidos";
        toast.success(`Horários ${actionLabel} com sucesso!`);

        if (result.notFoundDates && result.notFoundDates.length > 0) {
          toast.warning(
            `As datas ${result.notFoundDates.join(", ")} não possuem horários cadastrados`
          );
        }

        handleOpenChange(false);
      } else {
        toast.error(result.error || "Erro ao atualizar horários");
      }
    });
  };

  const endTimeOptions = startTime
    ? selectedDayTimes.filter(
        (t) => selectedDayTimes.indexOf(t) >= selectedDayTimes.indexOf(startTime)
      )
    : selectedDayTimes;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <Button
        onClick={() => setOpen(true)}
        variant="outline"
        className="h-full min-h-[160px] w-full items-start justify-start whitespace-normal rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-5 text-left shadow-none hover:border-white/20 hover:bg-white/[0.05]"
      >
        <span className="block w-full">
          <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
            ajustar
          </span>
          <span className="mt-3 block text-lg font-medium tracking-tight text-zinc-100">
            Editar horários
          </span>
          <span className="mt-1 block text-sm font-normal text-zinc-400">
            Adicione ou remova slots da agenda atual.
          </span>
        </span>
      </Button>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar agenda</DialogTitle>
          {step === "choose" && (
            <DialogDescription>Escolha a opção desejada:</DialogDescription>
          )}
          {step === "configure" && (
            <DialogDescription>
              {action === "add"
                ? "Adicione novos horários à sua agenda"
                : "Remova horários da sua agenda"}
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="px-6 pb-6">
          {step === "choose" && (
            <div className="mt-4 flex gap-3">
              <Button
                type="button"
                className="h-24 flex-1 flex-col gap-2 rounded-2xl border border-white/15 bg-white/[0.04] text-zinc-100 shadow-none hover:border-red-400/40 hover:bg-red-400/10 hover:text-zinc-100"
                onClick={() => handleActionSelect("remove")}
              >
                <Trash2 className="h-5 w-5 text-red-400" />
                <span>Remover</span>
              </Button>
              <Button
                type="button"
                className="h-24 flex-1 flex-col gap-2 rounded-2xl border border-white/15 bg-white/[0.04] text-zinc-100 shadow-none hover:border-emerald-400/40 hover:bg-emerald-400/10 hover:text-zinc-100"
                onClick={() => handleActionSelect("add")}
              >
                <Plus className="h-5 w-5 text-emerald-400" />
                <span>Adicionar</span>
              </Button>
            </div>
          )}

          {step === "configure" && (
            <div className="mt-4 space-y-6">
              <div className="space-y-2">
                <Label className="text-zinc-300">
                  Selecione os dias que deseja atualizar
                </Label>
                <div className="flex flex-wrap gap-2">
                  {sortedDates.length === 0 ? (
                    <p className="text-sm italic text-zinc-500">
                      Nenhum dia disponível na agenda
                    </p>
                  ) : (
                    sortedDates.map((date) => {
                      const selected = selectedDates.includes(date);
                      return (
                        <Button
                          key={date}
                          type="button"
                          size="sm"
                          className={
                            selected
                              ? "rounded-full bg-zinc-100 text-zinc-950 hover:bg-white"
                              : "rounded-full border border-white/15 bg-white/[0.04] text-zinc-200 shadow-none hover:bg-white/10 hover:text-zinc-100"
                          }
                          onClick={() => {
                            toggleDate(date);
                            setSelectedDates([date]);
                            setStartTime("");
                            setEndTime("");
                          }}
                        >
                          {date} - {getWeekDayLabel(date)}
                        </Button>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-zinc-300">Qual será o horário?</Label>
                {action === "add" ? (
                  <div className="space-y-1">
                    <span className="text-xs text-zinc-500">Horário</span>
                    <div
                      onPointerDownCapture={(event) => {
                        if (selectedDates.length > 0) return;
                        event.preventDefault();
                        event.stopPropagation();
                        toast.error("Selecione um dia para escolher o horário");
                      }}
                    >
                      <input
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        disabled={selectedDates.length === 0}
                        className="lp-datetime flex h-9 w-full rounded-md border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-zinc-100 shadow-xs placeholder:text-zinc-500 focus-visible:border-white/25 focus-visible:ring-[3px] focus-visible:ring-white/15 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
                      />
                    </div>
                  </div>
                ) : (
                  <div
                    className="grid grid-cols-2 gap-3"
                    onPointerDownCapture={(event) => {
                      if (selectedDates.length > 0) return;
                      event.preventDefault();
                      event.stopPropagation();
                      toast.error("Selecione um dia para escolher o horário");
                    }}
                  >
                    <div className="space-y-1">
                      <span className="text-xs text-zinc-500">Início</span>
                      <Select
                        value={startTime}
                        onValueChange={setStartTime}
                        disabled={selectedDates.length === 0}
                      >
                        <SelectTrigger className="w-full border-white/10 bg-white/[0.04] text-zinc-100 disabled:opacity-40">
                          <SelectValue placeholder="Início" />
                        </SelectTrigger>
                        <SelectContent className="border-white/10 bg-[#09090b] text-zinc-100">
                          {selectedDayTimes.map((time) => (
                            <SelectItem key={time} value={time}>
                              {time}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <span className="text-xs text-zinc-500">Fim</span>
                      <Select
                        value={endTime}
                        onValueChange={setEndTime}
                        disabled={selectedDates.length === 0}
                      >
                        <SelectTrigger className="w-full border-white/10 bg-white/[0.04] text-zinc-100 disabled:opacity-40">
                          <SelectValue placeholder="Fim" />
                        </SelectTrigger>
                        <SelectContent className="border-white/10 bg-[#09090b] text-zinc-100">
                          {endTimeOptions?.map((time) => (
                            <SelectItem key={time} value={time}>
                              {time}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}
              </div>

              {action === "add" && startTime && (
                <div className="rounded-md border border-white/10 bg-white/[0.04] p-3">
                  <p className="mb-1 text-xs text-zinc-500">
                    Horário que será adicionado:
                  </p>
                  <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2 py-0.5 text-xs text-emerald-200">
                    {startTime}
                  </span>
                </div>
              )}

              {action === "remove" && startTime && endTime && (
                <div className="rounded-md border border-white/10 bg-white/[0.04] p-3">
                  <p className="mb-1 text-xs text-zinc-500">
                    Horários que serão removidos:
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {getTimesInRange(
                      selectedDayTimes,
                      startTime,
                      endTime
                    ).map((t) => (
                      <span
                        key={t}
                        className="rounded-full border border-red-400/20 bg-red-400/10 px-2 py-0.5 text-xs text-red-200"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  type="button"
                  className="flex-1 rounded-full border border-white/15 bg-white/[0.04] text-zinc-200 shadow-none hover:bg-white/10 hover:text-zinc-100"
                  onClick={resetState}
                  disabled={isPending}
                >
                  Voltar
                </Button>
                <Button
                  type="button"
                  className="flex-1 rounded-full bg-zinc-100 text-zinc-950 hover:bg-white"
                  onClick={handleUpdate}
                  disabled={
                    isPending ||
                    selectedDates.length === 0 ||
                    !startTime ||
                    (action === "remove" && !endTime)
                  }
                >
                  {isPending && (
                    <Loader className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Atualizar
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
