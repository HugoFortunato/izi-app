import type { SupabaseClient } from "@supabase/supabase-js";

import { embed } from "@/lib/embeddings";
// import { withAccentFoldedCopy } from "@/lib/text-normalize";

function asText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function buildProfessionalContent(
  name: string,
  serviceNames: string[],
  bio: string
): string {
  const services = serviceNames.map((item) => item.trim()).filter(Boolean);
  const parts = [name.trim(), services.join(", "), bio.trim()].filter(Boolean);

  return parts.join(". ");
}

export async function indexProfessional(
  supabase: SupabaseClient,
  professionalId: string
): Promise<void> {
  const { data: professional, error: professionalError } = await supabase
    .from("professionals")
    .select("id, name, address")
    .eq("id", professionalId)
    .maybeSingle();

  if (professionalError) {
    console.error("Failed to get professional", professionalError);
    throw professionalError;
  }

  if (!professional?.id) {
    throw new Error("Profissional não encontrado.");
  }

  const { data: services, error: servicesError } = await supabase
    .from("services")
    .select("name")
    .eq("professional_id", professionalId);

  if (servicesError) {
    throw servicesError;
  }

  const content = buildProfessionalContent(
    asText(professional.name),
    (services ?? []).map((row) => asText(row.name)),
    asText(professional.address)
  );

  if (!content) {
    throw new Error("Sem conteúdo para gerar embedding.");
  }

  const embedding = await embed(content);
  const { error: upsertError } = await supabase
    .from("professional_embeddings")
    .upsert({
      professional_id: professionalId,
      content,
      embedding,
      updated_at: new Date().toISOString(),
    });

  if (upsertError) {
    throw upsertError;
  }
}

export function queueProfessionalIndex(
  supabase: SupabaseClient,
  professionalId: string
): void {
  void indexProfessional(supabase, professionalId).catch((error) => {
    console.error("Failed to index professional embedding", error);
  });
}
