"use server";

import { revalidatePath } from "next/cache";
import { APPOINTMENT_STATUS } from "@/lib/appointment-status";
import { createClient } from "@/utils/supabase/server";
import { queueProfessionalIndex } from "@/lib/professional-embedding";
import { parsePriceToCents } from "@/lib/services";
import { APPOINTMENT_DURATION_OPTIONS } from "@/lib/time-slots";

export type ServiceFormState = {
  success: boolean;
  error?: string;
  message?: string;
};

const DURATION_VALUES = new Set<number>(
  APPOINTMENT_DURATION_OPTIONS.map((item) => item.value)
);

function isMissingPriceColumn(error: {
  code?: string;
  message?: string;
  details?: string;
}) {
  const text = `${error.message ?? ""} ${error.details ?? ""}`.toLowerCase();

  return text.includes("price_cents");
}

function toDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export const updatedNextAppointment = async (professionalId: string) => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    return { success: false, error: "Não autenticado." };
  }

  const { data: professional } = await supabase
    .from("professionals")
    .select("id")
    .eq("id", professionalId)
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (!professional) {
    return { success: false, error: "Não autenticado." };
  }

  const { data: appointments } = await supabase
    .from("appointments")
    .select("*")
    .eq("professional_id", professional.id)
    .eq("status", APPOINTMENT_STATUS.scheduled)
    .order("date", { ascending: true })
    .order("time", { ascending: true })
    .limit(1);

  revalidatePath("/dashboard");

  return { success: true, data: appointments };
};

export async function createService(
  _prev: ServiceFormState,
  formData: FormData
): Promise<ServiceFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const duration = Number(formData.get("duration_minutes"));
  const priceCents = parsePriceToCents(
    String(formData.get("price_cents") ?? "")
  );

  if (!name) {
    return { success: false, error: "Informe o nome do serviço." };
  }

  if (!DURATION_VALUES.has(duration)) {
    return { success: false, error: "Escolha um tempo estimado válido." };
  }

  if (priceCents == null) {
    return { success: false, error: "Informe o preço do serviço." };
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    return { success: false, error: "Não autenticado." };
  }

  const { data: existing } = await supabase
    .from("professionals")
    .select("id")
    .eq("user_id", auth.user.id)
    .maybeSingle();

  let professionalId = existing?.id as string | undefined;

  if (!professionalId) {
    const phone = toDigits(
      (auth.user.user_metadata?.phone as string | undefined) ?? ""
    );
    const { data: inserted, error: insertProError } = await supabase
      .from("professionals")
      .insert({
        name:
          (auth.user.user_metadata?.username as string | undefined) ||
          auth.user.email?.split("@")[0] ||
          "Profissional",
        email: auth.user.email,
        user_id: auth.user.id,
        available_days: {},
        ...(phone ? { phone } : {}),
      })
      .select("id")
      .single();

    if (insertProError || !inserted) {
      return {
        success: false,
        error: "Não foi possível criar o perfil para salvar o serviço.",
      };
    }

    professionalId = inserted.id as string;
  }

  const payload = {
    professional_id: professionalId,
    name,
    duration_minutes: duration,
    price_cents: priceCents,
  };

  const { error } = await supabase.from("services").insert(payload);

  if (error && isMissingPriceColumn(error)) {
    const { error: fallbackError } = await supabase.from("services").insert({
      professional_id: professionalId,
      name,
      duration_minutes: duration,
    });

    if (!fallbackError) {
      revalidatePath("/dashboard");
      revalidatePath(`/schedule/${professionalId}`);
      queueProfessionalIndex(supabase, professionalId);

      return {
        success: true,
        message:
          "Serviço adicionado. Para gravar o preço, rode docs/sql/services-price.sql no Supabase.",
      };
    }

    console.error("Failed to create service without price", fallbackError);

    return {
      success: false,
      error: "Não foi possível salvar o serviço. Tente de novo.",
    };
  }

  if (error) {
    console.error("Failed to create service", error);

    return {
      success: false,
      error: "Não foi possível salvar o serviço. Tente de novo.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath(`/schedule/${professionalId}`);
  queueProfessionalIndex(supabase, professionalId);

  return { success: true, message: "Serviço adicionado." };
}

export async function deleteService(
  _prev: ServiceFormState,
  formData: FormData
): Promise<ServiceFormState> {
  const id = String(formData.get("service_id") ?? "").trim();

  if (!id) {
    return { success: false, error: "Serviço inválido." };
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();

  if (!auth.user) {
    return { success: false, error: "Não autenticado." };
  }

  const { data: professional } = await supabase
    .from("professionals")
    .select("id")
    .eq("user_id", auth.user.id)
    .maybeSingle();

  if (!professional) {
    return { success: false, error: "Não autenticado." };
  }

  const { error } = await supabase
    .from("services")
    .delete()
    .eq("id", id)
    .eq("professional_id", professional.id);

  if (error) {
    return { success: false, error: "Não foi possível remover o serviço." };
  }

  revalidatePath("/dashboard");
  revalidatePath(`/schedule/${professional.id}`);
  queueProfessionalIndex(supabase, professional.id);

  return { success: true, message: "Serviço removido." };
}
