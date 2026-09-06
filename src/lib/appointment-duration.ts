import type { SupabaseClient } from "@supabase/supabase-js";

import { asDurationMinutes } from "@/lib/slot-occupancy";

export async function resolveAppointmentDuration(
  client: SupabaseClient,
  durationMinutes: unknown,
  serviceId: unknown
): Promise<number | null> {
  const fromRow = asDurationMinutes(durationMinutes);

  if (fromRow) {
    return fromRow;
  }

  if (!serviceId) {
    return null;
  }

  const { data } = await client
    .from("services")
    .select("duration_minutes")
    .eq("id", String(serviceId))
    .maybeSingle();

  return asDurationMinutes(data?.duration_minutes);
}
