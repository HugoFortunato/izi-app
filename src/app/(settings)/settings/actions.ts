"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";

type AvailableDays = Record<string, string[]>;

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
}: {
  name: string;
  email: string;
  available_days: Record<string, string[]>;
}): Promise<ScheduleState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    return { error: "Não autenticado. Entre novamente." };
  }

  const { data: existing, error: lookupError } = await supabase
    .from("professionals")
    .select("id")
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (lookupError) {
    return { error: "Erro ao salvar disponibilidade. Tente novamente." };
  }

  const phone = toDigits(
    (auth.user.user_metadata?.phone as string | undefined) ?? ""
  );

  const query = existing
    ? supabase
        .from("professionals")
        .update({
          available_days,
          ...(phone ? { phone } : {}),
        })
        .eq("user_id", auth.user.id)
    : supabase.from("professionals").insert({
        name,
        email,
        available_days,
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
