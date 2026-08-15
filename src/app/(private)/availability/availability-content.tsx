"use client";

import React from "react";
import { Clock } from "lucide-react";
import TimeSlotActions from "@/components/time-slot-actions";

const weekDays = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
];

interface AvailabilityContentProps {
  available_days: Record<string, string[]>;
  sortedDates: string[];
}

export default function AvailabilityContent({
  available_days,
  sortedDates,
}: AvailabilityContentProps) {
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

  if (sortedDates.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="max-w-md mx-auto">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-white/5">
            <Clock className="h-8 w-8 text-zinc-500" />
          </div>
          <h3 className="mb-2 text-lg tracking-tight text-zinc-100">
            Nenhum horário configurado
          </h3>
          <p className="text-zinc-500">
            Configure sua disponibilidade nas configurações para começar a
            receber agendamentos.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {sortedDates.map((date) => {
        const times = available_days[date] || [];

        return (
          <div
            key={date}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition-colors hover:border-white/20"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-emerald-400/20 bg-emerald-400/10">
                <Clock className="h-5 w-5 text-emerald-300" />
              </div>
              <h3 className="text-lg tracking-tight text-zinc-100">
                {date} - {getDateLabels(date)}
              </h3>
            </div>

            {times.length === 0 ? (
              <p className="text-sm italic text-zinc-500">
                Sem horários disponíveis
              </p>
            ) : (
              <div className="space-y-2">
                {times.map((time, index) => (
                  <TimeSlotActions key={index} date={date} time={time} />
                ))}
              </div>
            )}

            <div className="mt-4 border-t border-white/10 pt-4">
              <p className="font-mono text-xs text-zinc-500">
                {times.length} horário{times.length !== 1 ? "s" : ""} disponível
                {times.length !== 1 ? "is" : ""}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
