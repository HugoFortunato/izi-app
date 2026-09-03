"use client";

import React from "react";
import { Card, CardContent } from "./ui/card";
import { useRouter } from "next/navigation";
import { privateCardClass } from "@/components/private/styles";
import { cn } from "@/lib/utils";

export default function AvailabilityCard() {
  const router = useRouter();

  return (
    <Card
      onClick={() => router.push("/availability")}
      className={cn(
        "cursor-pointer transition-colors hover:border-white/20 hover:bg-white/[0.05]",
        privateCardClass
      )}
    >
      <CardContent className="p-6">
        <div className="space-y-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-amber-200/50">
              03
            </p>
            <h2 className="mt-2 text-lg tracking-tight text-zinc-100">
              Edite sua disponibilidade
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Visualize e gerencie seus horários de disponibilidade.
            </p>
          </div>

          <div className="flex items-center justify-between">
            <div className="font-mono text-xs text-zinc-500">
              Clique para acessar
            </div>
            <div className="flex items-center text-zinc-500">
              <svg
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
