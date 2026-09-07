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

/** Local calendar day as `yyyy-MM-dd`, safe for date columns and filters. */
export function toIsoDateString(date: Date = new Date()): string {
  return format(normalizeCalendarDate(date), "yyyy-MM-dd");
}

/** `-MM-dd` suffix so 01/09 matches 2026-09-01 and 2028-09-01. */
export function isoDateMonthDaySuffix(isoDate: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return null;
  }

  return isoDate.slice(4);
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

/**
 * Availability keys are "dd/MM" with no year, so a day counts as upcoming when
 * it is still ahead in the current year, or early next year around December.
 */
export function isUpcomingDayKey(
  dayKey: string,
  now: Date = new Date()
): boolean {
  const [day, month] = dayKey.split("/").map(Number);

  if (!Number.isFinite(day) || !Number.isFinite(month)) {
    return false;
  }

  const monthIndex = month - 1;
  const currentMonth = now.getMonth();

  if (monthIndex > currentMonth) {
    return true;
  }

  if (monthIndex === currentMonth) {
    return day >= now.getDate();
  }

  return currentMonth >= 10 && month <= 3;
}

/** Sorts "dd/MM" keys, keeping January right after December. */
export function sortDayKeys(
  dayKeys: string[],
  now: Date = new Date()
): string[] {
  const rank = (key: string) => {
    const [day, month] = key.split("/").map(Number);
    const yearOffset = month - 1 < now.getMonth() ? 12 : 0;

    return (month + yearOffset) * 100 + day;
  };

  return [...dayKeys].sort((a, b) => rank(a) - rank(b));
}
