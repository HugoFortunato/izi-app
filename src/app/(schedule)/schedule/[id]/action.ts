"use server";

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { professionalAcceptsBookings } from "@/lib/subscription-access";
import { getAppUrl } from "@/lib/app-url";

export type ScheduleState =
  | {
      success: true;
      error?: undefined;
      whatsappUrl?: string;
      appointmentId?: number;
    }
  | { success?: false; error: string };

export async function doSchedule(
  _prevState: ScheduleState,
  formData: FormData
): Promise<ScheduleState> {
  const supabase = await createClient();

  const { data } = await supabase.auth.getUser();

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
    .select("*")
    .eq("professional_id", professional_id)
    .eq("date", date)
    .eq("time", time)
    .single();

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
  const rescheduleUrl = `${getAppUrl()}/schedule/${professional_id}?reagendar=${appointmentId}`;

  const dateObj = new Date(date);
  const day = String(dateObj.getDate()).padStart(2, "0");
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const formattedDate = `${day}/${month}`;

  const message = `Olá! Estou agendando meu horário para o dia ${formattedDate} às ${time}.${reason ? ` Motivo: ${reason}` : ""} (ID: ${appointmentId}). Para reagendar: ${rescheduleUrl}`;

  const professionalPhone =
    `55${data.user?.user_metadata?.phone?.replace(/\D/g, "") || "5511989333434"}` ||
    "5511989333434";

  const whatsappUrl = `https://wa.me/${professionalPhone}?text=${encodeURIComponent(message)}`;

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

  return { success: true };
}
