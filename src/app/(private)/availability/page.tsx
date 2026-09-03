import React from "react";
import { redirect } from "next/navigation";

import { createClient } from "@/utils/supabase/server";
import AvailabilityContent from "./availability-content";

export default async function Availability() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data?.user) {
    redirect("/signin");
  }

  const name = data?.user?.user_metadata?.username;

  const { data: userInfo } = await supabase
    .from("professionals")
    .select("*")
    .eq("name", name)
    .single();

  const available_days_raw = userInfo?.available_days;

  let available_days: Record<string, string[]> = {};

  if (typeof available_days_raw === "string") {
    try {
      available_days = JSON.parse(available_days_raw);
    } catch {
      available_days = {};
    }
  } else if (
    typeof available_days_raw === "object" &&
    available_days_raw !== null
  ) {
    available_days = available_days_raw as Record<string, string[]>;
  }

  const availableDates = Object.keys(available_days).filter(
    (date) =>
      available_days[date] &&
      Array.isArray(available_days[date]) &&
      available_days[date].length > 0
  );

  const sortedDates = availableDates.sort((a, b) => {
    const [dayA, monthA] = a.split("/").map(Number);
    const [dayB, monthB] = b.split("/").map(Number);

    if (monthA !== monthB) {
      return monthA - monthB;
    }
    return dayA - dayB;
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-amber-200/50">
          ~/disponibilidade#
        </p>
        <h1 className="mt-3 text-3xl font-medium tracking-tight text-zinc-100">
          Minha Disponibilidade
        </h1>
        <p className="mt-2 text-zinc-400">
          Visualize e gerencie seus horários de disponibilidade
        </p>
      </div>

      <AvailabilityContent
        available_days={available_days}
        sortedDates={sortedDates}
      />
    </div>
  );
}
