"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { LogOut } from "lucide-react";

import { logout } from "@/app/logout/actions";
import DigitRain from "@/components/landing/digit-rain";
import HeroCalendar from "@/components/landing/hero-calendar";
import PlanStatusTag from "@/components/plan-status-tag";
import type { PlanNavbarTag } from "@/lib/billing";
import { cn } from "@/lib/utils";

export default function AuthShell({
  kicker,
  title,
  description,
  note,
  align = "center",
  wide = false,
  wideMax = "lg",
  userName,
  planTag,
  showLogout = false,
  asideExtra,
  showAsideVisual = true,
  children,
}: {
  kicker: string;
  title: string;
  description: string;
  note?: string;
  align?: "center" | "start";
  wide?: boolean;
  wideMax?: "lg" | "2xl";
  userName?: string;
  planTag?: PlanNavbarTag;
  showLogout?: boolean;
  asideExtra?: React.ReactNode;
  showAsideVisual?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#09090b] font-sans text-zinc-100 antialiased">
      <header className="z-40 shrink-0 border-b border-white/5 bg-[#09090b]/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="font-mono text-sm tracking-[0.28em]">
            izi
          </Link>
          <div className="flex items-center gap-3 sm:gap-5">
            {userName ? (
              <p className="flex min-w-0 items-center gap-2" title={userName}>
                {planTag ? <PlanStatusTag tag={planTag} /> : null}
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/10 font-mono text-[11px] text-zinc-200">
                  {userName.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[7.5rem] truncate font-mono text-xs text-zinc-200 sm:max-w-[14rem]">
                  {userName}
                </span>
              </p>
            ) : planTag ? (
              <PlanStatusTag tag={planTag} />
            ) : null}
            <Link
              href="/"
              className="shrink-0 font-mono text-xs text-zinc-400 hover:text-zinc-100"
            >
              Página inicial
            </Link>
            {showLogout ? (
              <form action={logout}>
                <button
                  type="submit"
                  className="flex shrink-0 items-center gap-1.5 font-mono text-xs text-zinc-400 hover:text-zinc-100"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sair
                </button>
              </form>
            ) : null}
          </div>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 overflow-hidden lg:grid-cols-2">
        <aside className="relative hidden min-h-0 overflow-y-auto border-r border-white/5 lg:flex lg:flex-col px-10 py-8 xl:px-14 xl:py-10">
          <DigitRain />
          <motion.div
            className={cn(
              "relative z-10 shrink-0",
              asideExtra ? "w-full max-w-none" : "max-w-lg"
            )}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
              {kicker}
            </p>
            <h1 className="mt-3 text-4xl font-medium leading-[1.08] tracking-tight xl:text-5xl">
              {title}
            </h1>
            <p className="mt-3 max-w-md text-base leading-relaxed text-zinc-400">
              {description}
            </p>
            {note ? (
              <p className="mt-4 max-w-md border-l border-amber-200/40 pl-3 font-mono text-xs leading-relaxed text-zinc-400">
                {note}
              </p>
            ) : null}
            {asideExtra ? (
              <div className="relative z-10 mt-8 w-full">{asideExtra}</div>
            ) : null}
          </motion.div>
          {showAsideVisual ? (
            <div className="relative z-10 mt-4 flex min-h-0 flex-1 items-end justify-center overflow-hidden">
              <HeroCalendar size="auth" />
            </div>
          ) : null}
        </aside>

        <main
          className={cn(
            "relative flex min-h-0 justify-center overflow-y-auto px-6 py-6 sm:py-8",
            align === "start" ? "items-start" : "items-center"
          )}
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(251,191,36,0.07),transparent_55%)] lg:hidden" />
          <motion.div
            className={cn(
              "relative z-10 w-full",
              wide ? (wideMax === "2xl" ? "max-w-2xl" : "max-w-lg") : "max-w-md"
            )}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
