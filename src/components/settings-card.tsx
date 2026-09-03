"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { privateCardClass } from "@/components/private/styles";
import { cn } from "@/lib/utils";

export default function SettingsCard({
  canConfigure = true,
}: {
  canConfigure?: boolean;
}) {
  const router = useRouter();

  return (
    <section className={cn(privateCardClass, "p-8 sm:p-10")}>
      <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-amber-200/50">
        primeiro passo
      </p>
      <h2 className="mt-3 max-w-lg text-3xl font-medium tracking-tight text-zinc-100">
        Monte sua disponibilidade para liberar o link.
      </h2>
      <p className="mt-3 max-w-md text-zinc-400">
        {canConfigure
          ? "Sem horários abertos, o cliente não tem o que escolher. Configure os dias e os slots uma vez — depois é só compartilhar."
          : "Cadastre pelo menos um serviço acima. Depois você libera os dias e os horários."}
      </p>
      <button
        type="button"
        onClick={() => {
          if (!canConfigure) return;
          router.push("/settings");
        }}
        disabled={!canConfigure}
        className={cn(
          "mt-8 rounded-full px-5 py-2.5 text-sm font-medium",
          canConfigure
            ? "bg-zinc-100 text-zinc-950 hover:bg-white"
            : "cursor-not-allowed bg-white/10 text-zinc-500"
        )}
      >
        Configurar agenda
      </button>
    </section>
  );
}
