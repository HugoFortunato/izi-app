/** Minutes from midnight for "HH:MM" (24h). Invalid → NaN. */
export function timeToMinutes(time: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());

  if (!match) {
    return Number.NaN;
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return Number.NaN;
  }

  return hours * 60 + minutes;
}

export function minutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/**
 * Slot starts from workday start until before end, stepping by duration.
 * Example: 08:00–17:00, 120 min → 08:00, 10:00, 12:00, 14:00, 16:00
 */
export function generateTimeSlots(
  start: string,
  end: string,
  durationMinutes: number
): string[] {
  const startMin = timeToMinutes(start);
  const endMin = timeToMinutes(end);

  if (
    !Number.isFinite(startMin) ||
    !Number.isFinite(endMin) ||
    !Number.isInteger(durationMinutes) ||
    durationMinutes < 1 ||
    startMin >= endMin
  ) {
    return [];
  }

  const slots: string[] = [];

  for (let t = startMin; t < endMin; t += durationMinutes) {
    slots.push(minutesToTime(t));
  }

  return slots;
}

const WORKDAY_FIRST_OPTION = "06:00";
const WORKDAY_LAST_OPTION = "23:00";

/** Selectable start/end times, stepping by `stepMinutes` (e.g. 20 → 06:20). */
export function buildWorkdayTimeOptions(stepMinutes: number): string[] {
  if (!Number.isInteger(stepMinutes) || stepMinutes < 1) {
    return [WORKDAY_FIRST_OPTION, WORKDAY_LAST_OPTION];
  }

  return [
    ...generateTimeSlots(
      WORKDAY_FIRST_OPTION,
      WORKDAY_LAST_OPTION,
      stepMinutes
    ),
    WORKDAY_LAST_OPTION,
  ];
}

/** Closest option to `time`, so changing the step never leaves an invalid value. */
export function snapToClosestOption(time: string, options: string[]): string {
  if (options.includes(time)) {
    return time;
  }

  const target = timeToMinutes(time);

  if (!Number.isFinite(target) || options.length === 0) {
    return options[0] ?? time;
  }

  return options.reduce((closest, option) =>
    Math.abs(timeToMinutes(option) - target) <
    Math.abs(timeToMinutes(closest) - target)
      ? option
      : closest
  );
}

export const APPOINTMENT_DURATION_OPTIONS = [
  { value: 10, label: "10 min" },
  { value: 15, label: "15 min" },
  { value: 20, label: "20 min" },
  { value: 30, label: "30 min" },
  { value: 40, label: "40 min" },
  { value: 45, label: "45 min" },
  { value: 60, label: "1 hora" },
  { value: 90, label: "1h 30" },
  { value: 120, label: "2 horas" },
  { value: 180, label: "3 horas" },
  { value: 240, label: "4 horas" },
] as const;

export const DEFAULT_WORKDAY_START = "08:00";
export const DEFAULT_WORKDAY_END = "17:00";
export const DEFAULT_APPOINTMENT_DURATION = 30;

export function formatDurationMinutes(minutes: number): string {
  const option = APPOINTMENT_DURATION_OPTIONS.find(
    (item) => item.value === minutes
  );

  if (option) {
    return option.label;
  }

  if (minutes % 60 === 0) {
    const hours = minutes / 60;

    return hours === 1 ? "1 hora" : `${hours} horas`;
  }

  return `${minutes} min`;
}
