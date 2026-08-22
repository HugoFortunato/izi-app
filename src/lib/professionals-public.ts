import { createClient } from "@supabase/supabase-js";

export type PublicProfessional = {
  id: string;
  name: string;
  available_days: Record<string, string[]> | null;
};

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
