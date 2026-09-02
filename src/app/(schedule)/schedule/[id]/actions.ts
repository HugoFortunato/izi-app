"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/utils/supabase/admin";
import { professionalAcceptsBookings } from "@/lib/subscription-access";
import { getProfessionalOwnerPhone } from "@/lib/professional-phone";
import {
  buildCancellationWhatsAppMessage,
  buildWhatsAppUrl,
} from "@/lib/whatsapp-messages";
export type ScheduleState =
  | {
      success: true;
      error?: undefined;
      appointmentId?: number | string;
      message?: string;
      /** Slot the appointment had before a reschedule, for the WhatsApp text. */
      previousDate?: string;
      previousTime?: string;
      /** Only for cancellations: the row is gone, so the link comes from here. */
      whatsappUrl?: string;
    }
  | { success?: false; error: string };

export async function doSchedule(
  _prevState: ScheduleState,
  formData: FormData
): Promise<ScheduleState> {
  const date = formData.get("date") as string;
  const time = formData.get("time") as string;
  const reason = formData.get("reason") as string;
  const client_name = formData.get("client_name") as string;
  const client_phone = formData.get("client_phone") as string;
  const professional_id = formData.get("professional_id") as string;

  if (!client_name || !date || !time) {
    return { error: "Campos obrigatórios não preenchidos." };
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

  const { data: existingAppointment } = await admin
    .from("appointments")
    .select("id")
    .eq("professional_id", professional_id)
    .eq("date", date)
    .eq("time", time)
    .maybeSingle();

  if (existingAppointment) {
    return { error: "Horário indisponível. Por favor, escolha outro horário." };
  }

  const { data: inserted, error } = await admin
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

  return { success: true, appointmentId: inserted.id as number };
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
    .select("id, professional_id, date, time")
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
    .update({ date, time, reminder_sent_at: null })
    .eq("id", appointmentId);

  if (error) {
    return { error: "Não foi possível reagendar. Tente novamente." };
  }

  revalidatePath("/appointments");
  revalidatePath("/dashboard");

  return {
    success: true,
    message: "Horário reagendado.",
    appointmentId,
    previousDate: appointment.date,
    previousTime: appointment.time,
  };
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
    .select("id, professional_id, client_name, date, time")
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

  // Sem revalidatePath aqui: ele invalida o router cache e faz o Next recarregar
  // a própria rota ?gestao=<id>, que já não acha o agendamento e troca a tela de
  // sucesso pelo "não encontrado", derrubando o handoff do WhatsApp. As telas do
  // profissional são dinâmicas e buscam do banco a cada request.
  const { data: professional } = await admin
    .from("professionals")
    .select("user_id")
    .eq("id", professional_id)
    .maybeSingle();

  const phone = await getProfessionalOwnerPhone(
    professional_id,
    professional?.user_id
  );

  const whatsappUrl = phone
    ? (buildWhatsAppUrl(
        phone,
        buildCancellationWhatsAppMessage({
          date: appointment.date,
          time: appointment.time,
          clientName: appointment.client_name,
          appointmentId: appointment.id,
        })
      ) ?? undefined)
    : undefined;

  return { success: true, message: "Agendamento cancelado.", whatsappUrl };
}
