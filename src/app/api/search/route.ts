import { NextResponse } from "next/server";

import { embed } from "@/lib/embeddings";
import {
  getPublicProfessionals,
  type PublicProfessional,
} from "@/lib/professionals-public";
import { createClient } from "@/utils/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MATCH_COUNT = 10;
const MIN_SIMILARITY = 0.3;

type SearchMatch = {
  professional_id: string;
  similarity: number;
};

export type SearchResult = PublicProfessional & {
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

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";

  if (!query) {
    return NextResponse.json(
      { error: "Informe o termo de busca em ?q=." },
      { status: 400 }
    );
  }

  try {
    const queryEmbedding = await embed(query);
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("search_professionals", {
      query_embedding: queryEmbedding,
      match_count: MATCH_COUNT,
    });

    if (error) {
      console.error("search_professionals failed", error);
      return NextResponse.json(
        { error: "Não foi possível buscar profissionais." },
        { status: 500 }
      );
    }

    const matches = (Array.isArray(data) ? data : [])
      .map(asMatch)
      .filter((row): row is SearchMatch => row !== null)
      .filter((row) => row.similarity > MIN_SIMILARITY);

    const professionals = await getPublicProfessionals(
      matches.map((row) => row.professional_id)
    );
    const similarityById = new Map(
      matches.map((row) => [row.professional_id, row.similarity])
    );

    const results: SearchResult[] = professionals.flatMap((professional) => {
      const similarity = similarityById.get(professional.id);

      return similarity == null ? [] : [{ ...professional, similarity }];
    });

    return NextResponse.json({ query, results });
  } catch (error) {
    console.error("Semantic search failed", error);
    return NextResponse.json(
      { error: "Não foi possível buscar profissionais." },
      { status: 500 }
    );
  }
}
