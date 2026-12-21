import { createClient } from "@supabase/supabase-js";
import type { PublicService } from "@/lib/services";
import type { PublicTestimonial } from "@/lib/profile";

export type PublicProfessional = {
  id: string;
  name: string;
  available_days: Record<string, string[]> | null;
  photo_url: string | null;
  instagram: string | null;
  address: string | null;
  phone: string | null;
};

export type { PublicService, PublicTestimonial };

function publicSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  return createClient(url, anonKey);
}

function asOptionalText(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : null;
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
    photo_url: asOptionalText(row.photo_url),
    instagram: asOptionalText(row.instagram),
    address: asOptionalText(row.address),
    phone: asOptionalText(row.phone),
  };
}

export async function getPublicProfessionals(
  ids: string[]
): Promise<PublicProfessional[]> {
  const unique = [...new Set(ids.filter(Boolean))];
  const loaded = await Promise.all(unique.map(getPublicProfessional));
  const byId = new Map(
    loaded
      .filter((row): row is PublicProfessional => row !== null)
      .map((row) => [row.id, row])
  );

  return ids.flatMap((id) => {
    const row = byId.get(id);
    return row ? [row] : [];
  });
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
      (
        row
      ): row is {
        id: string;
        name: string;
        duration_minutes: number;
        price_cents?: number | null;
      } =>
        Boolean(row?.id) &&
        typeof row.name === "string" &&
        Number.isInteger(row.duration_minutes)
    )
    .map(
      (row): PublicService => ({
        id: row.id,
        name: row.name,
        duration_minutes: row.duration_minutes,
        price_cents:
          typeof row.price_cents === "number" &&
          Number.isInteger(row.price_cents)
            ? row.price_cents
            : null,
      })
    );
}

export async function getPublicTestimonials(
  professionalId: string
): Promise<PublicTestimonial[]> {
  const supabase = publicSupabase();

  if (!supabase) {
    return [];
  }

  const { data, error } = await supabase.rpc("get_public_testimonials", {
    p_professional_id: professionalId,
  });

  if (error) {
    return [];
  }

  const rows = Array.isArray(data) ? data : [];

  return rows
    .filter(
      (row): row is PublicTestimonial =>
        Boolean(row?.id) &&
        typeof row.author_name === "string" &&
        typeof row.content === "string"
    )
    .map((row) => ({
      id: row.id,
      author_name: row.author_name.trim(),
      content: row.content.trim(),
    }))
    .filter((row) => row.author_name.length > 0 && row.content.length > 0);
}
