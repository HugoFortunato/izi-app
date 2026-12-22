import { embed } from "@/lib/embeddings";
import {
  getPublicProfessionals,
  type PublicProfessional,
} from "@/lib/professionals-public";
import { professionalAcceptsBookings } from "@/lib/subscription-access";
import { searchQueryVariants } from "@/lib/text-normalize";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient } from "@/utils/supabase/server";

export const SEARCH_MATCH_COUNT = 10;
export const SEARCH_MIN_SIMILARITY = 0.3;

export type SearchResult = PublicProfessional & {
  similarity: number;
};

export type SearchProfessionalsResult =
  | { ok: true; query: string; results: SearchResult[] }
  | { ok: false; error: string };

type SearchMatch = {
  professional_id: string;
  similarity: number;
};

function asMatch(row: unknown): SearchMatch | null {
  if (!row || typeof row !== "object") {
    return null;
  }

  const record = row as {
    professional_id?: unknown;
    similarity?: unknown;
  };

  if (typeof record.professional_id !== "string") {
    return null;
  }

  const similarity = Number(record.similarity);

  if (!Number.isFinite(similarity)) {
    return null;
  }

  return {
    professional_id: record.professional_id,
    similarity,
  };
}

export function parseSearchQuery(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0]?.trim() ?? "";
  }

  return value?.trim() ?? "";
}

export async function searchProfessionals(
  rawQuery: string
): Promise<SearchProfessionalsResult> {
  const query = rawQuery.trim();

  if (!query) {
    return { ok: false, error: "Informe o termo de busca." };
  }

  try {
    const supabase = await createClient();
    const similarityById = new Map<string, number>();

    for (const variant of searchQueryVariants(query)) {
      const queryEmbedding = await embed(variant);
      const { data, error } = await supabase.rpc("search_professionals", {
        query_embedding: queryEmbedding,
        match_count: SEARCH_MATCH_COUNT,
      });

      if (error) {
        console.error("search_professionals failed", error);
        return { ok: false, error: "Não foi possível buscar profissionais." };
      }

      const matches = (Array.isArray(data) ? data : [])
        .map(asMatch)
        .filter((row): row is SearchMatch => row !== null);

      for (const match of matches) {
        const previous = similarityById.get(match.professional_id) ?? 0;

        if (match.similarity > previous) {
          similarityById.set(match.professional_id, match.similarity);
        }
      }
    }

    const matches = [...similarityById.entries()]
      .map(([professional_id, similarity]) => ({
        professional_id,
        similarity,
      }))
      .filter((row) => row.similarity > SEARCH_MIN_SIMILARITY)
      .sort((left, right) => right.similarity - left.similarity)
      .slice(0, SEARCH_MATCH_COUNT);

    const professionals = await getPublicProfessionals(
      matches.map((row) => row.professional_id)
    );
    const scoreById = new Map(
      matches.map((row) => [row.professional_id, row.similarity])
    );

    const ranked: SearchResult[] = professionals.flatMap((professional) => {
      const similarity = scoreById.get(professional.id);

      return similarity == null ? [] : [{ ...professional, similarity }];
    });

    return {
      ok: true,
      query,
      results: await keepBookableProfessionals(ranked),
    };
  } catch (error) {
    console.error("Semantic search failed", error);
    return { ok: false, error: "Não foi possível buscar profissionais." };
  }
}

async function keepBookableProfessionals(
  results: SearchResult[]
): Promise<SearchResult[]> {
  if (results.length === 0) {
    return results;
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("professionals")
    .select("id, user_id")
    .in(
      "id",
      results.map((row) => row.id)
    );

  if (error) {
    console.error("Failed to load professional owners for search", error);
    return results;
  }

  const userIdByProfessional = new Map(
    (data ?? []).flatMap((row) => {
      if (typeof row.id !== "string") {
        return [];
      }

      return [
        [row.id, typeof row.user_id === "string" ? row.user_id : null] as const,
      ];
    })
  );

  const flags = await Promise.all(
    results.map(async (professional) => ({
      professional,
      accepts: await professionalAcceptsBookings(
        userIdByProfessional.get(professional.id) ?? null
      ),
    }))
  );

  return flags.filter((row) => row.accepts).map((row) => row.professional);
}
