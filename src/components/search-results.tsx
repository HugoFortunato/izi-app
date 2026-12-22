import Image from "next/image";
import Link from "next/link";
import { MapPin } from "lucide-react";

import { privateCardClass } from "@/components/private/styles";
import type { PublicService } from "@/lib/services";
import type { SearchResult } from "@/lib/search-professionals";
import { cn } from "@/lib/utils";

export type SearchResultCard = SearchResult & {
  services: PublicService[];
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return "?";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export default function SearchResults({
  query,
  results,
}: {
  query: string;
  results: SearchResultCard[];
}) {
  if (results.length === 0) {
    return (
      <div className="mt-10 max-w-lg">
        <p className="text-lg text-zinc-100">
          Nenhum profissional perto de “{query}”.
        </p>
        <p className="mt-2 text-sm text-zinc-400">
          Tente outro termo — a busca também encontra serviços parecidos, não só
          o nome exato.
        </p>
      </div>
    );
  }

  return (
    <ul className="mt-8 grid gap-4 sm:grid-cols-2">
      {results.map((professional) => {
        const services = professional.services.slice(0, 3);

        return (
          <li key={professional.id}>
            <Link
              href={`/schedule/${professional.id}`}
              className={cn(
                privateCardClass,
                "flex h-full flex-col gap-4 p-4 transition hover:border-amber-200/30 hover:bg-white/[0.05]"
              )}
            >
              <div className="flex gap-3">
                {professional.photo_url ? (
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/10">
                    <Image
                      src={professional.photo_url}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="64px"
                    />
                  </div>
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10 font-mono text-sm text-zinc-200">
                    {initials(professional.name)}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-base font-medium tracking-tight text-zinc-100">
                    {professional.name}
                  </p>
                  {professional.address ? (
                    <p className="mt-1 flex items-start gap-1.5 text-sm text-zinc-400">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      <span className="line-clamp-2">
                        {professional.address}
                      </span>
                    </p>
                  ) : null}
                </div>
              </div>

              {services.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {services.map((service) => (
                    <span
                      key={service.id}
                      className="max-w-full truncate rounded-full bg-white/10 px-2 py-0.5 font-mono text-[11px] text-zinc-200"
                    >
                      {service.name}
                    </span>
                  ))}
                </div>
              ) : null}

              <span className="mt-auto font-mono text-xs text-amber-200/80">
                Agendar →
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
