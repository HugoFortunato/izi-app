"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader } from "lucide-react";
import { toast } from "sonner";

import Reveal from "@/components/landing/reveal";
import { cn } from "@/lib/utils";

const BENEFITS = [
  "Link único de agendamento",
  "Cliente marca sozinho, sem criar conta",
  "Painel com os próximos horários",
  "Confirmação pronta no WhatsApp",
  "Você controla a disponibilidade",
  "7 dias grátis para testar",
];

export default function PricingCard({
  isAuthenticated,
  className,
}: {
  isAuthenticated: boolean;
  className?: string;
}) {
  const [isPending, setIsPending] = useState(false);

  const handleSubscribe = async () => {
    setIsPending(true);

    try {
      const response = await fetch("/api/checkout", { method: "POST" });

      const payload = (await response.json()) as {
        url?: string;
        error?: string;
      };

      if (!response.ok || !payload.url) {
        toast.error(payload.error || "Não foi possível iniciar o checkout.");
        return;
      }

      window.location.href = payload.url;
    } catch {
      toast.error("Erro ao iniciar o checkout. Tente novamente.");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Reveal
      className={cn(
        "rounded-2xl border border-white/10 bg-white/[0.03] p-8 sm:p-10",
        className
      )}
    >
      <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
        plano único
      </p>
      <h3 className="mt-3 text-2xl font-medium tracking-tight text-zinc-100">
        izi mensal
      </h3>
      <p className="mt-5 font-mono text-4xl tracking-tight text-zinc-100 sm:text-5xl">
        R$ 14,99
        <span className="ml-2 text-base text-zinc-500">/mês</span>
      </p>
      <p className="mt-3 text-sm text-zinc-400">
        Um plano para a agenda inteira. Sem surpresa na fatura.
      </p>
      <ul className="mt-8 space-y-3">
        {BENEFITS.map((benefit) => (
          <li
            key={benefit}
            className="flex gap-3 border-b border-white/5 pb-3 font-mono text-sm text-zinc-300 last:border-b-0"
          >
            <span className="text-amber-200/80">→</span>
            {benefit}
          </li>
        ))}
      </ul>
      {isAuthenticated ? (
        <button
          type="button"
          onClick={() => void handleSubscribe()}
          disabled={isPending}
          className="mt-8 inline-flex w-full items-center justify-center rounded-full bg-zinc-100 px-5 py-2.5 text-sm font-medium text-zinc-950 hover:bg-white disabled:opacity-60"
        >
          {isPending ? <Loader className="h-4 w-4 animate-spin" /> : "Assinar"}
        </button>
      ) : (
        <Link
          href="/signup"
          className="mt-8 inline-flex w-full items-center justify-center rounded-full bg-zinc-100 px-5 py-2.5 text-sm font-medium text-zinc-950 hover:bg-white"
        >
          Assinar
        </Link>
      )}
    </Reveal>
  );
}
