"use client";

import { Search } from "lucide-react";
import { useFormStatus } from "react-dom";

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-zinc-100 px-5 text-sm font-medium text-zinc-950 hover:bg-white disabled:opacity-60"
    >
      <Search className="h-4 w-4" />
      {pending ? "Buscando…" : "Buscar"}
    </button>
  );
}

export default function SearchForm({ defaultQuery }: { defaultQuery: string }) {
  // console.log("defaultQuery", defaultQuery);
  return (
    <form
      key={defaultQuery}
      action="/search"
      method="get"
      className="flex flex-col gap-3 sm:flex-row sm:items-center"
    >
      <label className="sr-only" htmlFor="search-q">
        O que você procura
      </label>
      <input
        id="search-q"
        name="q"
        type="search"
        required
        defaultValue={defaultQuery}
        placeholder="Ex.: degradê, massagem, aula de inglês"
        className="h-11 w-full rounded-full border border-white/15 bg-white/[0.04] px-4 text-base text-zinc-100 outline-none placeholder:text-zinc-500 focus-visible:border-amber-200/40 focus-visible:ring-2 focus-visible:ring-amber-200/20"
      />

      <SubmitButton />
    </form>
  );
}
