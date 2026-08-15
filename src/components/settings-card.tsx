"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { privateCardClass } from "@/components/private/styles";
import { cn } from "@/lib/utils";

export default function SettingsCard() {
  const router = useRouter();

  return (
    <section className={cn(privateCardClass, "p-8 sm:p-10")}>
      <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
        primeiro passo
      </p>
      <h2 className="mt-3 max-w-lg text-3xl font-medium tracking-tight text-zinc-100">
        Monte sua disponibilidade para liberar o link.
      </h2>
      <p className="mt-3 max-w-md text-zinc-400">
        Sem horários abertos, o cliente não tem o que escolher. Configure os
        dias e os slots uma vez — depois é só compartilhar.
      </p>
      <button
        type="button"
        onClick={() => router.push("/settings")}
        className="mt-8 rounded-full bg-zinc-100 px-5 py-2.5 text-sm font-medium text-zinc-950 hover:bg-white"
      >
        Configurar agenda
      </button>
    </section>
  );
}
