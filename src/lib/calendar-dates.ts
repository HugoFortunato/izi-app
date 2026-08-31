import { eachDayOfInterval, format, isSunday, startOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";

/** Normalizes react-day-picker dates to a local calendar day (no time drift). */
export function normalizeCalendarDate(date: Date): Date {
  const isUtcMidnight =
    date.getUTCHours() === 0 &&
    date.getUTCMinutes() === 0 &&
    date.getUTCSeconds() === 0 &&
    date.getUTCMilliseconds() === 0 &&
    (date.getDate() !== date.getUTCDate() ||
      date.getMonth() !== date.getUTCMonth() ||
      date.getFullYear() !== date.getUTCFullYear());

  if (isUtcMidnight) {
    return startOfDay(
      new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
    );
  }

  return startOfDay(
    new Date(date.getFullYear(), date.getMonth(), date.getDate())
  );
}

export function getBusinessDaysInRange(
  startDate?: Date,
  endDate?: Date
): Array<{
  display: string;
  value: string;
}> {
  if (!startDate || !endDate) {
    return [];
  }

  const start = startOfDay(startDate);
  const end = startOfDay(endDate);

  if (end < start) {
    return [];
  }

  return eachDayOfInterval({ start, end })
    .filter((day) => !isSunday(day))
    .map(toCalendarDayOption);
}

export function toCalendarDayOption(day: Date): {
  display: string;
  value: string;
} {
  return {
    value: format(day, "dd/MM"),
    display: format(day, "dd/MM - EEEE", { locale: ptBR }),
  };
}

export function sortCalendarDates(dates: Date[]): Date[] {
  return [...dates].sort((a, b) => a.getTime() - b.getTime());
}
