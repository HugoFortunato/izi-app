import { embed } from "@/lib/embeddings";
import {
  getPublicProfessionals,
  type PublicProfessional,
} from "@/lib/professionals-public";

import { createClient } from "@/utils/supabase/server";

export const SEARCH_MATCH_COUNT = 1000000;
export const SEARCH_MIN_SIMILARITY = 0.2;
export const SEARCH_LEXICAL_SCORE = 1;

export type SearchResult = PublicProfessional & {
  similarity: number;
};

export type SearchProfessionalsResult =
  | { ok: true; query: string; results: SearchResult[] }
  | { ok: false; error: string; details?: string };

function describeError(error: unknown): string {
  if (!error) {
    return "erro desconhecido";
  }

  if (typeof error === "string") {
    return error;
  }

  if (typeof error === "object") {
    const record = error as {
      message?: unknown;
      code?: unknown;
      details?: unknown;
      hint?: unknown;
    };

    return [record.code, record.message, record.details, record.hint]
      .filter((value) => typeof value === "string" && value.trim().length > 0)
      .join(" — ");
  }

  return String(error);
}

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

function stripDiacritics(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "");
}

function foldDiacritics(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function normalizedText(text: string): string {
  return foldDiacritics(stripDiacritics(text));
}

function queryTokens(query: string): string[] {
  return query.split(" ").filter((token) => token.length >= 2);
}

function lexicalScore(
  content: string,
  query: string,
  tokens: string[]
): number {
  const haystack = normalizedText(content);

  if (!haystack) {
    return 0;
  }

  if (query.length >= 2 && haystack.includes(query)) {
    return SEARCH_LEXICAL_SCORE;
  }

  if (tokens.length > 0 && tokens.every((token) => haystack.includes(token))) {
    return SEARCH_LEXICAL_SCORE;
  }

  return 0;
}

function keepBestScore(
  similarityById: Map<string, number>,
  professionalId: string,
  similarity: number
) {
  const previous = similarityById.get(professionalId) ?? 0;

  if (similarity > previous) {
    similarityById.set(professionalId, similarity);
  }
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
  const normalizeQuery = normalizedText(query);

  if (!normalizeQuery) {
    return { ok: false, error: "Informe o termo de busca." };
  }

  try {
    const supabase = await createClient();
    const similarityById = new Map<string, number>();
    const tokens = queryTokens(normalizeQuery);

    const { data: documents, error: lexicalError } = await supabase
      .from("professional_embeddings")
      .select("professional_id, content");

    if (lexicalError) {
      console.error("hybrid lexical search failed", lexicalError);
    } else {
      for (const document of documents ?? []) {
        if (typeof document.professional_id !== "string") {
          continue;
        }

        const content =
          typeof document.content === "string" ? document.content : "";
        const score = lexicalScore(content, normalizeQuery, tokens);

        if (score > 0) {
          keepBestScore(similarityById, document.professional_id, score);
        }
      }
    }

    try {
      for (const variant of normalizeQuery.split(" ")) {
        const queryEmbedding = await embed(variant);
        const { data, error } = await supabase.rpc("search_professionals", {
          query_embedding: queryEmbedding,
          match_count: SEARCH_MATCH_COUNT,
        });

        if (error) {
          console.error("search_professionals failed", error);
          if (similarityById.size === 0) {
            return {
              ok: false,
              error: "Não foi possível buscar profissionais.",
              details: describeError(error),
            };
          }
          break;
        }

        const vectorMatches = (Array.isArray(data) ? data : [])
          .map(asMatch)
          .filter((row): row is SearchMatch => row !== null);

        for (const match of vectorMatches) {
          keepBestScore(
            similarityById,
            match.professional_id,
            match.similarity
          );
        }
      }
    } catch (error) {
      console.error("Semantic search failed", error);
      if (similarityById.size === 0) {
        return {
          ok: false,
          error: "Não foi possível buscar profissionais.",
          details: describeError(error),
        };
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
      query: normalizeQuery,
      results: ranked,
    };
  } catch (error) {
    console.error("Semantic search failed", error);
    return {
      ok: false,
      error: "Não foi possível buscar profissionais.",
      details: describeError(error),
    };
  }
}
