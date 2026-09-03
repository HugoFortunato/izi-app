"use client";

import React, { useState } from "react";
import { Button } from "./ui/button";
import { privateCardClass } from "@/components/private/styles";
import { getAppUrl } from "@/lib/app-url";
import { cn } from "@/lib/utils";

interface ScheduleLinkProps {
  activityToken: string;
}

export default function ScheduleLink({ activityToken }: ScheduleLinkProps) {
  const [isCopied, setIsCopied] = useState(false);
  const url = `${getAppUrl()}/schedule/${activityToken}`;

  const copyToClipboard = () => {
    setIsCopied(true);
    navigator.clipboard.writeText(url);
  };

  return (
    <section className={cn(privateCardClass, "p-6 sm:p-8")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-amber-200/50">
            compartilhe
          </p>
          <h2 className="mt-2 text-xl tracking-tight text-zinc-100">
            Seu link de agenda
          </h2>
          <p className="mt-1 max-w-lg text-sm text-zinc-400">
            Envie para o cliente. Ele escolhe o horário sem criar conta.
          </p>
        </div>
        <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-200">
          ativo
        </span>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <code className="min-w-0 flex-1 truncate rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 font-mono text-sm text-zinc-300">
          {url}
        </code>
        <Button
          onClick={copyToClipboard}
          className="h-11 shrink-0 rounded-full bg-zinc-100 px-5 text-sm font-medium text-zinc-950 hover:bg-white"
        >
          {isCopied ? "Copiado" : "Copiar link"}
        </Button>
      </div>
    </section>
  );
}
