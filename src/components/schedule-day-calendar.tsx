"use client";

import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

import {
  buildScheduleCalendarMonths,
  WEEKDAY_SHORT_LABELS,
} from "@/lib/calendar-dates";
import { cn } from "@/lib/utils";

export default function ScheduleDayCalendar({
  dayKeys,
  selectedKey,
  onSelect,
}: {
  dayKeys: string[];
  selectedKey: string;
  onSelect: (dayKey: string, isoDate: string) => void;
}) {
  const months = buildScheduleCalendarMonths(dayKeys);

  if (months.length === 0) {
    return (
      <p className="mt-4 text-sm text-zinc-400">Não há dias disponíveis.</p>
    );
  }

  return (
    <div className="mt-3 space-y-5">
      {months.map((month) => (
        <div key={month.label}>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-400">
            {month.label}
          </p>
          <div className="mt-3 grid grid-cols-7">
            {WEEKDAY_SHORT_LABELS.map((label) => (
              <span
                key={label}
                className="text-center font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500"
              >
                {label}
              </span>
            ))}
          </div>
          <div className="mt-1 space-y-1">
            {month.weeks.map((week, weekIndex) => (
              <div key={weekIndex} className="grid grid-cols-7">
                {week.map((cell, dayIndex) =>
                  cell ? (
                    <button
                      key={cell.key}
                      type="button"
                      aria-pressed={selectedKey === cell.key}
                      aria-label={format(cell.date, "EEEE, d 'de' MMMM", {
                        locale: ptBR,
                      })}
                      onClick={() => onSelect(cell.key, cell.iso)}
                      className={cn(
                        "mx-auto flex h-10 w-10 items-center justify-center rounded-full text-sm tabular-nums transition-colors",
                        selectedKey === cell.key
                          ? "bg-zinc-100 font-medium text-zinc-950"
                          : cell.isToday
                            ? "text-amber-100 hover:bg-white/10"
                            : cell.isWeekend
                              ? "text-zinc-500 hover:bg-white/10 hover:text-zinc-200"
                              : "text-zinc-200 hover:bg-white/10 hover:text-zinc-100"
                      )}
                    >
                      {cell.dayNumber}
                    </button>
                  ) : (
                    <span key={`${weekIndex}-${dayIndex}`} className="h-10" />
                  )
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
