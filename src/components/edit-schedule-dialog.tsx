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
  availableDays: Record<string, string[]>;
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
  console.log(selectedDates, "teste3");

  // const availableTimes = Array.from(
  //   new Set(Object.values(availableDays).flat())
  // ).sort();

  console.log(availableDays, "teste2");

  const sortedDates = Object.keys(availableDays)
    .filter(
      (date) =>
        availableDays[date] &&
        Array.isArray(availableDays[date]) &&
        availableDays[date].length > 0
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

  console.log(selectedDates, "teste2");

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

      if (
        availableDays[selectedDates[0]].indexOf(startTime) >
        availableDays[selectedDates[0]].indexOf(endTime)
      ) {
        toast.error("O horário de início deve ser anterior ao horário de fim");
        return;
      }

      timesToSend = getTimesInRange(
        availableDays[selectedDates[0]],
        startTime,
        endTime
      );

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
    ? availableDays[selectedDates[0]].filter(
        (t) =>
          availableDays[selectedDates[0]].indexOf(t) >=
          availableDays[selectedDates[0]].indexOf(startTime)
      )
    : availableDays[selectedDates[0]];

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <Button
        onClick={() => setOpen(true)}
        variant="outline"
        className="w-full border-dashed border-2 border-gray-300 hover:border-gray-400 h-auto py-4"
      >
        <span className="text-sm font-medium text-gray-600">Editar agenda</span>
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
            <div className="flex gap-3 mt-4">
              <Button
                variant="outline"
                className="flex-1 h-20 flex-col gap-2 hover:border-red-300 hover:bg-red-50"
                onClick={() => handleActionSelect("remove")}
              >
                <Trash2 className="w-5 h-5 text-red-500" />
                <span>Remover</span>
              </Button>
              <Button
                variant="outline"
                className="flex-1 h-20 flex-col gap-2 hover:border-green-300 hover:bg-green-50"
                onClick={() => handleActionSelect("add")}
              >
                <Plus className="w-5 h-5 text-green-500" />
                <span>Adicionar</span>
              </Button>
            </div>
          )}

          {step === "configure" && (
            <div className="mt-4 space-y-6">
              <div className="space-y-2">
                <Label>Selecione os dias que deseja atualizar</Label>
                <div className="flex flex-wrap gap-2">
                  {sortedDates.length === 0 ? (
                    <p className="text-sm text-gray-400 italic">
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
                          variant={selected ? "default" : "outline"}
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
                <Label>Qual será o horário?</Label>
                {action === "add" ? (
                  <div className="space-y-1">
                    <span className="text-xs text-gray-500">Horário</span>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:border-ring"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <span className="text-xs text-gray-500">Início</span>
                      <Select value={startTime} onValueChange={setStartTime}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Início" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableDays[selectedDates[0]]?.map((time) => (
                            <SelectItem key={time} value={time}>
                              {time}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <span className="text-xs text-gray-500">Fim</span>
                      <Select value={endTime} onValueChange={setEndTime}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Fim" />
                        </SelectTrigger>
                        <SelectContent>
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
                <div className="rounded-md bg-gray-50 p-3">
                  <p className="text-xs text-gray-500 mb-1">
                    Horário que será adicionado:
                  </p>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700">
                    {startTime}
                  </span>
                </div>
              )}

              {action === "remove" && startTime && endTime && (
                <div className="rounded-md bg-gray-50 p-3">
                  <p className="text-xs text-gray-500 mb-1">
                    Horários que serão removidos:
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {getTimesInRange(
                      availableDays[selectedDates[0]],
                      startTime,
                      endTime
                    ).map((t) => (
                      <span
                        key={t}
                        className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={resetState}
                  disabled={isPending}
                >
                  Voltar
                </Button>
                <Button
                  className="flex-1"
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
