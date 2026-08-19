"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

const TARGET = 20;
const STEP_MS = 48;

export default function UserCount({ className }: { className?: string }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reduceMotion) {
      setCount(TARGET);
      return;
    }

    let current = 0;
    const id = window.setInterval(() => {
      current += 1;
      setCount(current);

      if (current >= TARGET) {
        window.clearInterval(id);
      }
    }, STEP_MS);

    return () => window.clearInterval(id);
  }, []);

  return (
    <p className={cn(className)} aria-live="polite">
      <span className="font-mono text-3xl tabular-nums tracking-tight text-zinc-100 sm:text-4xl">
        +{count}
      </span>
      <span className="mt-1 block font-mono text-[11px] uppercase tracking-[0.22em] text-zinc-500">
        usuários gerenciando seus próprios horários
      </span>
    </p>
  );
}
