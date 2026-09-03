"use client";

import Link from "next/link";
import { CalendarDays, CalendarPlus, Clock } from "lucide-react";
import { privateCardClass } from "@/components/private/styles";
import { cn } from "@/lib/utils";

export default function DashboardShortcuts({
  daysCount,
  slotsCount,
}: {
  daysCount: number;
  slotsCount: number;
}) {
  return (
    <div className="grid h-full grid-cols-1 gap-4 sm:grid-cols-2">
      <Link
        href="/appointments"
        className={cn(
          privateCardClass,
          "group p-5 transition-colors hover:border-amber-200/30 hover:bg-amber-400/[0.04]"
        )}
      >
        <CalendarDays className="h-4 w-4 text-zinc-500" />
        <h2 className="mt-4 text-lg tracking-tight">Agendamentos</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Ver, editar ou cancelar horários marcados.
        </p>
        <p className="mt-4 font-mono text-xs text-zinc-500 group-hover:text-zinc-300">
          abrir →
        </p>
      </Link>

      <Link
        href="/availability"
        className={cn(
          privateCardClass,
          "group p-5 transition-colors hover:border-amber-200/30 hover:bg-amber-400/[0.04]"
        )}
      >
        <Clock className="h-4 w-4 text-zinc-500" />
        <h2 className="mt-4 text-lg tracking-tight">Disponibilidade</h2>
        <p className="mt-1 text-sm text-zinc-400">
          {daysCount} dia{daysCount === 1 ? "" : "s"} · {slotsCount} horário
          {slotsCount === 1 ? "" : "s"} livre
          {slotsCount === 1 ? "" : "s"}
        </p>
        <p className="mt-4 font-mono text-xs text-zinc-500 group-hover:text-zinc-300">
          abrir →
        </p>
      </Link>

      <Link
        href="/settings"
        className={cn(
          privateCardClass,
          "group p-5 transition-colors hover:border-amber-200/30 hover:bg-amber-400/[0.04] sm:col-span-2"
        )}
      >
        <CalendarPlus className="h-4 w-4 text-zinc-500" />
        <h2 className="mt-4 text-lg tracking-tight">Adicionar dias</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Abra novos dias na agenda. Os que já estão publicados continuam no ar.
        </p>
        <p className="mt-4 font-mono text-xs text-zinc-500 group-hover:text-zinc-300">
          abrir →
        </p>
      </Link>
    </div>
  );
}
