"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import {
  mergeAvailableDays,
  parseAvailableDays,
  type AvailableDays,
} from "@/lib/available-days";

interface UserData {
  created_at: string;
  id: string;
  name: string;
  email: string;
  available_days: AvailableDays;
}

export type ScheduleState =
  | { success: true; error?: undefined; data: UserData }
  | { success?: false; error: string; data?: UserData };

function toDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export async function createActivity({
  name,
  email,
  available_days,
  removed_days = [],
}: {
  name: string;
  email: string;
  available_days: Record<string, string[]>;
  removed_days?: string[];
}): Promise<ScheduleState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    return { error: "Não autenticado. Entre novamente." };
  }

  const { data: existing, error: lookupError } = await supabase
    .from("professionals")
    .select("id, available_days")
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (lookupError) {
    return { error: "Erro ao salvar disponibilidade. Tente novamente." };
  }

  const currentDays = parseAvailableDays(existing?.available_days);
  const hasPublishedDays = Object.keys(currentDays).length > 0;

  if (!hasPublishedDays) {
    if (!existing?.id) {
      return {
        error: "Cadastre um serviço no painel antes de montar a agenda.",
      };
    }

    const { count } = await supabase
      .from("services")
      .select("id", { count: "exact", head: true })
      .eq("professional_id", existing.id);

    if (!count) {
      return {
        error: "Cadastre um serviço no painel antes de montar a agenda.",
      };
    }
  }

  const mergedDays = mergeAvailableDays(
    currentDays,
    available_days,
    removed_days
  );

  const phone = toDigits(
    (auth.user.user_metadata?.phone as string | undefined) ?? ""
  );

  const query = existing
    ? supabase
        .from("professionals")
        .update({
          available_days: mergedDays,
          ...(phone ? { phone } : {}),
        })
        .eq("user_id", auth.user.id)
    : supabase.from("professionals").insert({
        name,
        email,
        available_days: mergedDays,
        user_id: auth.user.id,
        ...(phone ? { phone } : {}),
      });

  const { error, data } = await query.select().single();

  if (error || !data) {
    return { error: "Erro ao salvar disponibilidade. Tente novamente." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/settings");
  revalidatePath("/availability");

  return { success: true, data: data as UserData };
}
