import {
  DEFAULT_APPOINTMENT_DURATION,
  minutesToTime,
  timeToMinutes,
} from "@/lib/time-slots";

export type AppointmentBlock = {
  time: string;
  durationMinutes: number | null;
};

function sortGrid(grid: string[]): string[] {
  return [...grid].sort((a, b) => timeToMinutes(a) - timeToMinutes(b));
}

function normalizeTime(time: string): string {
  const trimmed = time.trim();
  const hhmm = /^\d{1,2}:\d{2}:\d{2}$/.test(trimmed)
    ? trimmed.slice(0, 5)
    : trimmed;
  const minutes = timeToMinutes(hhmm);

  if (!Number.isFinite(minutes)) {
    return hhmm;
  }

  return minutesToTime(minutes);
}

/** Smallest gap between consecutive chips; used as the length of the last slot. */
function gridStepMinutes(sorted: string[]): number {
  let step = 0;

  for (let i = 0; i < sorted.length - 1; i += 1) {
    const diff = timeToMinutes(sorted[i + 1]) - timeToMinutes(sorted[i]);

    if (diff > 0 && (step === 0 || diff < step)) {
      step = diff;
    }
  }

  return step || DEFAULT_APPOINTMENT_DURATION;
}

/** Slots that fall inside an appointment. Null duration = only the start chip. */
export function occupiedSlotSet(
  grid: string[],
  blocks: AppointmentBlock[]
): Set<string> {
  const occupied = new Set<string>();
  const sorted = sortGrid(grid);

  for (const block of blocks) {
    const start = normalizeTime(block.time);

    if (!block.durationMinutes || block.durationMinutes < 1) {
      occupied.add(start);
      continue;
    }

    const startMin = timeToMinutes(start);
    const endMin = startMin + block.durationMinutes;

    for (const slot of sorted) {
      const t = timeToMinutes(slot);

      if (t >= startMin && t < endMin) {
        occupied.add(slot);
      }
    }
  }

  return occupied;
}

/** True when this grid slot can be the start of a service of `durationMinutes`. */
export function canStartServiceAt(
  slot: string,
  durationMinutes: number,
  grid: string[],
  occupied: Set<string>
): boolean {
  const startMin = timeToMinutes(slot);

  if (!Number.isFinite(startMin) || durationMinutes < 1) {
    return false;
  }

  const endMin = startMin + durationMinutes;
  const sorted = sortGrid(grid);
  const from = sorted.filter((item) => timeToMinutes(item) >= startMin);

  if (!from[0] || normalizeTime(from[0]) !== normalizeTime(slot)) {
    return false;
  }

  let coveredUntil = startMin;

  for (let i = 0; i < from.length; i += 1) {
    const current = from[i];
    const currentMin = timeToMinutes(current);

    if (currentMin > coveredUntil) {
      return false;
    }

    if (occupied.has(current)) {
      return false;
    }

    const nextMin =
      i < from.length - 1
        ? timeToMinutes(from[i + 1])
        : currentMin + gridStepMinutes(sorted);

    coveredUntil = nextMin;

    if (coveredUntil >= endMin) {
      return true;
    }
  }

  return coveredUntil >= endMin;
}

export function slotsCoveredByStart(
  slot: string,
  durationMinutes: number,
  grid: string[]
): string[] {
  const startMin = timeToMinutes(slot);
  const endMin = startMin + durationMinutes;

  return sortGrid(grid).filter((item) => {
    const t = timeToMinutes(item);

    return t >= startMin && t < endMin;
  });
}

export function blocksOverlap(
  startA: string,
  durationA: number | null,
  startB: string,
  durationB: number | null,
  grid: string[]
): boolean {
  const setA = occupiedSlotSet(grid, [
    { time: startA, durationMinutes: durationA },
  ]);
  const setB = occupiedSlotSet(grid, [
    { time: startB, durationMinutes: durationB },
  ]);

  for (const slot of setA) {
    if (setB.has(slot)) {
      return true;
    }
  }

  return false;
}

/** True when this start cannot be booked against the other blocks on the grid. */
export function startConflicts(
  start: string,
  durationMinutes: number | null,
  grid: string[],
  otherBlocks: AppointmentBlock[]
): boolean {
  if (grid.length === 0) {
    return true;
  }

  const startNorm = normalizeTime(start);
  const onGrid = grid.some((slot) => normalizeTime(slot) === startNorm);

  if (!onGrid) {
    return true;
  }

  const occupied = occupiedSlotSet(grid, otherBlocks);

  if (durationMinutes && durationMinutes > 0) {
    return !canStartServiceAt(startNorm, durationMinutes, grid, occupied);
  }

  return occupied.has(startNorm);
}
