import {
  eachDayOfInterval,
  endOfWeek,
  format,
  isSameDay,
  isSunday,
  startOfDay,
  startOfWeek,
} from "date-fns";
import { ptBR } from "date-fns/locale";

const WEEK_STARTS_ON = 0 as const;

export const WEEKDAY_SHORT_LABELS = [
  "dom",
  "seg",
  "ter",
  "qua",
  "qui",
  "sex",
  "sáb",
] as const;

export type ScheduleCalendarCell = {
  key: string;
  iso: string;
  date: Date;
  dayNumber: number;
  isWeekend: boolean;
  isToday: boolean;
};

export type ScheduleCalendarMonth = {
  label: string;
  weeks: Array<Array<ScheduleCalendarCell | null>>;
};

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

/** Resolves a "dd/MM" availability key to a local date, including year wrap. */
export function dayKeyToDate(
  dayKey: string,
  now: Date = new Date()
): Date | null {
  const [day, month] = dayKey.split("/").map(Number);

  if (!Number.isFinite(day) || !Number.isFinite(month)) {
    return null;
  }

  const monthIndex = month - 1;
  let year = now.getFullYear();

  if (monthIndex < now.getMonth() && now.getMonth() >= 10 && month <= 3) {
    year += 1;
  }

  const date = startOfDay(new Date(year, monthIndex, day));

  if (date.getMonth() !== monthIndex || date.getDate() !== day) {
    return null;
  }

  return date;
}

export function dayKeyToIsoDate(
  dayKey: string,
  now: Date = new Date()
): string | null {
  const date = dayKeyToDate(dayKey, now);

  return date ? toIsoDateString(date) : null;
}

function monthHeading(date: Date): string {
  const raw = format(date, "MMMM yyyy", { locale: ptBR });

  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function buildScheduleCalendarMonths(
  dayKeys: string[],
  now: Date = new Date()
): ScheduleCalendarMonth[] {
  const sorted = sortDayKeys(
    dayKeys.filter((key) => isUpcomingDayKey(key, now)),
    now
  );
  const resolved = sorted
    .map((key) => {
      const date = dayKeyToDate(key, now);

      return date ? { key, date, iso: toIsoDateString(date) } : null;
    })
    .filter(
      (item): item is { key: string; date: Date; iso: string } => item !== null
    );

  const byMonth = new Map<string, typeof resolved>();

  for (const item of resolved) {
    const monthKey = format(item.date, "yyyy-MM");
    const list = byMonth.get(monthKey) ?? [];
    list.push(item);
    byMonth.set(monthKey, list);
  }

  const availableByIso = new Map(resolved.map((item) => [item.iso, item]));

  return [...byMonth.values()].map((items) => {
    const first = items[0].date;
    const last = items[items.length - 1].date;
    const days = eachDayOfInterval({
      start: startOfWeek(first, { weekStartsOn: WEEK_STARTS_ON }),
      end: endOfWeek(last, { weekStartsOn: WEEK_STARTS_ON }),
    });
    const weeks: Array<Array<ScheduleCalendarCell | null>> = [];

    for (let index = 0; index < days.length; index += 7) {
      const slice = days.slice(index, index + 7);
      const week = slice.map((day) => {
        const match = availableByIso.get(toIsoDateString(day));

        if (!match) {
          return null;
        }

        const weekday = day.getDay();

        return {
          key: match.key,
          iso: match.iso,
          date: match.date,
          dayNumber: day.getDate(),
          isWeekend: weekday === 0 || weekday === 6,
          isToday: isSameDay(day, now),
        };
      });

      if (week.some((cell) => cell !== null)) {
        weeks.push(week);
      }
    }

    return {
      label: monthHeading(first),
      weeks,
    };
  });
}
