"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { professionalAcceptsBookings } from "@/lib/subscription-access";
import {
  buildBookingWhatsAppMessage,
  buildWhatsAppUrl,
  getAppointmentManageUrl,
  toWhatsAppPhoneDigits,
} from "@/lib/whatsapp-messages";

export type ScheduleState =
  | {
      success: true;
      error?: undefined;
      whatsappUrl?: string;
      appointmentId?: number;
      message?: string;
    }
  | { success?: false; error: string };

async function getProfessionalOwnerPhone(
  professionalId: string,
  userId: string | null | undefined
): Promise<string | null> {
  const admin = createAdminClient();

  const { data: professional } = await admin
    .from("professionals")
    .select("phone")
    .eq("id", professionalId)
    .maybeSingle();

  const fromRow = toWhatsAppPhoneDigits(professional?.phone ?? null);

  if (fromRow) {
    return fromRow;
  }

  if (!userId) {
    return null;
  }

  try {
    const { data, error } = await admin.auth.admin.getUserById(userId);

    if (error || !data.user) {
      console.error("WhatsApp: falha ao buscar dono da agenda", error?.message);
      return null;
    }

    const meta = data.user.user_metadata as Record<string, unknown> | undefined;
    const rawPhone =
      (typeof meta?.phone === "string" && meta.phone) ||
      (typeof meta?.telefone === "string" && meta.telefone) ||
      data.user.phone ||
      null;

    const fromAuth = toWhatsAppPhoneDigits(rawPhone);

    // Keep professionals.phone in sync for the next public booking.
    if (fromAuth) {
      const localPhone = fromAuth.startsWith("55")
        ? fromAuth.slice(2)
        : fromAuth;

      await admin
        .from("professionals")
        .update({ phone: localPhone })
        .eq("id", professionalId);
    }

    return fromAuth;
  } catch (error) {
    console.error("WhatsApp: erro ao resolver telefone do profissional", error);
    return null;
  }
}

export async function doSchedule(
  _prevState: ScheduleState,
  formData: FormData
): Promise<ScheduleState> {
  const supabase = await createClient();

  const date = formData.get("date") as string;
  const time = formData.get("time") as string;
  const reason = formData.get("reason") as string;
  const client_name = formData.get("client_name") as string;
  const client_phone = formData.get("client_phone") as string;
  const professional_id = formData.get("professional_id") as string;

  if (!client_name || !date || !time) {
    return { error: "Campos obrigatórios não preenchidos." };
  }

  const { data: professional } = await supabase
    .from("professionals")
    .select("user_id")
    .eq("id", professional_id)
    .maybeSingle();

  const acceptsBookings = await professionalAcceptsBookings(
    professional?.user_id ?? null
  );

  if (!acceptsBookings) {
    return { error: "Esta agenda não está disponível no momento." };
  }

  const { data: existingAppointment } = await supabase
    .from("appointments")
    .select("id")
    .eq("professional_id", professional_id)
    .eq("date", date)
    .eq("time", time)
    .maybeSingle();

  if (existingAppointment) {
    return { error: "Horário indisponível. Por favor, escolha outro horário." };
  }

  const { data: inserted, error } = await supabase
    .from("appointments")
    .insert({
      professional_id,
      client_name,
      client_phone,
      date,
      time,
      reason,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    return { error: "Erro ao agendar. Tente novamente." };
  }

  const appointmentId = inserted.id as number;
  const manageUrl = getAppointmentManageUrl(professional_id, appointmentId);
  const message = buildBookingWhatsAppMessage({
    date,
    time,
    reason,
    appointmentId,
    manageUrl,
  });

  const professionalPhone = await getProfessionalOwnerPhone(
    professional_id,
    professional?.user_id
  );

  if (!professionalPhone) {
    console.error(
      "WhatsApp: telefone do profissional não encontrado",
      professional_id,
      professional?.user_id
    );

    return { success: true, appointmentId };
  }

  const whatsappUrl = buildWhatsAppUrl(professionalPhone, message);

  if (!whatsappUrl) {
    return { success: true, appointmentId };
  }

  return { success: true, whatsappUrl, appointmentId };
}

export async function doReschedule(
  _prevState: ScheduleState,
  formData: FormData
): Promise<ScheduleState> {
  const appointmentId = (formData.get("appointment_id") as string)?.trim();
  const time = formData.get("time") as string;
  const date = formData.get("date") as string;
  const professional_id = formData.get("professional_id") as string;

  if (!appointmentId || !time || !date || !professional_id) {
    return { error: "Informe o ID, o dia e o horário." };
  }

  const admin = createAdminClient();

  const { data: professional } = await admin
    .from("professionals")
    .select("user_id")
    .eq("id", professional_id)
    .maybeSingle();

  const acceptsBookings = await professionalAcceptsBookings(
    professional?.user_id ?? null
  );

  if (!acceptsBookings) {
    return { error: "Esta agenda não está disponível no momento." };
  }

  const { data: appointment } = await admin
    .from("appointments")
    .select("id, professional_id")
    .eq("id", appointmentId)
    .maybeSingle();

  if (!appointment || appointment.professional_id !== professional_id) {
    return { error: "Agendamento não encontrado." };
  }

  const { data: clash } = await admin
    .from("appointments")
    .select("id")
    .eq("professional_id", professional_id)
    .eq("date", date)
    .eq("time", time)
    .neq("id", appointmentId)
    .maybeSingle();

  if (clash) {
    return { error: "Horário indisponível. Por favor, escolha outro horário." };
  }

  const { error } = await admin
    .from("appointments")
    .update({ date, time })
    .eq("id", appointmentId);

  if (error) {
    return { error: "Não foi possível reagendar. Tente novamente." };
  }

  revalidatePath("/appointments");
  revalidatePath("/dashboard");

  return { success: true, message: "Horário reagendado." };
}

export async function doCancelAppointment(
  _prevState: ScheduleState,
  formData: FormData
): Promise<ScheduleState> {
  const appointmentId = (formData.get("appointment_id") as string)?.trim();
  const professional_id = formData.get("professional_id") as string;

  if (!appointmentId || !professional_id) {
    return { error: "Informe o código do agendamento." };
  }

  const admin = createAdminClient();

  const { data: appointment } = await admin
    .from("appointments")
    .select("id, professional_id")
    .eq("id", appointmentId)
    .maybeSingle();

  if (!appointment || appointment.professional_id !== professional_id) {
    return { error: "Agendamento não encontrado." };
  }

  const { error } = await admin
    .from("appointments")
    .delete()
    .eq("id", appointmentId)
    .eq("professional_id", professional_id);

  if (error) {
    return { error: "Não foi possível cancelar. Tente novamente." };
  }

  revalidatePath("/appointments");
  revalidatePath("/dashboard");

  return { success: true, message: "Agendamento cancelado." };
}
