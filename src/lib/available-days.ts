import { isUpcomingDayKey } from "@/lib/calendar-dates";

export type AvailableDays = Record<string, string[]>;

function safeParse(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Reads professionals.available_days, which may be jsonb or a JSON string. */
export function parseAvailableDays(raw: unknown): AvailableDays {
  const value = typeof raw === "string" ? safeParse(raw) : raw;

  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).filter(
      (entry): entry is [string, string[]] =>
        Array.isArray(entry[1]) && entry[1].length > 0
    )
  );
}

/**
 * Keeps days already published and folds in the new ones, so the professional
 * can grow the schedule over the month instead of rebuilding it every time.
 * Past days are dropped, since "dd/MM" keys would come back next year.
 */
export function mergeAvailableDays(
  current: AvailableDays,
  incoming: AvailableDays,
  removed: string[] = []
): AvailableDays {
  const merged: AvailableDays = {};

  Object.entries(current).forEach(([day, times]) => {
    if (isUpcomingDayKey(day)) {
      merged[day] = times;
    }
  });

  Object.entries(incoming).forEach(([day, times]) => {
    if (times.length > 0) {
      merged[day] = times;
    }
  });

  removed.forEach((day) => {
    delete merged[day];
  });

  return merged;
}
