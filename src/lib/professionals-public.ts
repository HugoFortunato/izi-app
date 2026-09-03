import { createClient } from "@supabase/supabase-js";
import type { PublicService } from "@/lib/services";

export type PublicProfessional = {
  id: string;
  name: string;
  available_days: Record<string, string[]> | null;
};

export type { PublicService };

function publicSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  return createClient(url, anonKey);
}

export async function getPublicProfessional(
  id: string
): Promise<PublicProfessional | null> {
  const supabase = publicSupabase();

  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase.rpc("get_public_professional", {
    p_id: id,
  });

  if (error) {
    console.error("Failed to load public professional", error.message);
    return null;
  }

  const row = Array.isArray(data) ? data[0] : data;

  if (!row?.id) {
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    available_days: row.available_days ?? null,
  };
}

export async function getPublicServices(
  professionalId: string
): Promise<PublicService[]> {
  const supabase = publicSupabase();

  if (!supabase) {
    return [];
  }

  const { data, error } = await supabase.rpc("get_public_services", {
    p_professional_id: professionalId,
  });

  if (error) {
    return [];
  }

  const rows = Array.isArray(data) ? data : [];

  return rows
    .filter(
      (row): row is PublicService =>
        Boolean(row?.id) &&
        typeof row.name === "string" &&
        Number.isInteger(row.duration_minutes)
    )
    .map((row) => ({
      id: row.id,
      name: row.name,
      duration_minutes: row.duration_minutes,
    }));
}
