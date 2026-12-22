import type { Metadata } from "next";
import Link from "next/link";

import SearchForm from "@/components/search-form";
import SearchResults, {
  type SearchResultCard,
} from "@/components/search-results";
import { getPublicServices } from "@/lib/professionals-public";
import {
  parseSearchQuery,
  searchProfessionals,
} from "@/lib/search-professionals";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type PageProps = {
  searchParams: Promise<{ q?: string | string[] }>;
};

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const query = parseSearchQuery((await searchParams).q);

  if (!query) {
    return {
      title: "Buscar profissionais",
      description:
        "Encontre profissionais no izi pelo que você precisa — mesmo que o cadastro use outras palavras.",
    };
  }

  return {
    title: `Busca: ${query}`,
    description: `Profissionais relacionados a “${query}” no izi.`,
  };
}

export default async function SearchPage({ searchParams }: PageProps) {
  const query = parseSearchQuery((await searchParams).q);

  let error: string | null = null;
  let results: SearchResultCard[] = [];

  if (query) {
    const outcome = await searchProfessionals(query);

    if (!outcome.ok) {
      error = outcome.details
        ? `${outcome.error} ${outcome.details}`
        : outcome.error;
    } else {
      results = await Promise.all(
        outcome.results.map(async (professional) => ({
          ...professional,
          services: await getPublicServices(professional.id),
        }))
      );
    }
  }

  return (
    <div>
      <header className="sticky top-0 z-40 border-b border-white/5 bg-[#09090b]/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Link href="/" className="font-mono text-sm tracking-[0.28em]">
            izi
          </Link>
          <Link
            href="/"
            className="font-mono text-xs text-zinc-400 hover:text-zinc-100"
          >
            Início
          </Link>
        </div>
      </header>

      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-14">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
          busca · profissionais
        </p>
        <h1 className="mt-4 text-3xl font-medium tracking-tight text-zinc-100 sm:text-4xl">
          O que você precisa?
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-400 sm:text-base">
          A busca entende o significado, não só a palavra. “Degradê” pode
          encontrar quem cadastrou corte masculino.
        </p>

        <div className="mt-8">
          <SearchForm defaultQuery={query} />
        </div>

        {!query ? (
          <p className="mt-10 text-sm text-zinc-500">
            Digite um serviço ou especialidade para ver profissionais.
          </p>
        ) : null}

        {error ? (
          <p className="mt-10 text-sm text-red-300" role="alert">
            {error}
          </p>
        ) : null}

        {query && !error ? (
          <SearchResults query={query} results={results} />
        ) : null}
      </div>
    </div>
  );
}
