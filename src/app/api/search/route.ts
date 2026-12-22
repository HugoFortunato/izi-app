import { NextResponse } from "next/server";

import { searchProfessionals } from "@/lib/search-professionals";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";

  if (!query) {
    return NextResponse.json(
      { error: "Informe o termo de busca em ?q=." },
      { status: 400 }
    );
  }

  const outcome = await searchProfessionals(query);

  if (!outcome.ok) {
    return NextResponse.json(
      { error: outcome.error, details: outcome.details },
      { status: 500 }
    );
  }

  return NextResponse.json({
    query: outcome.query,
    results: outcome.results,
  });
}
