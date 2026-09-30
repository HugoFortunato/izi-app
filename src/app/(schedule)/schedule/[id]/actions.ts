"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/utils/supabase/admin";
import { professionalAcceptsBookings } from "@/lib/subscription-access";
import { getProfessionalOwnerPhone } from "@/lib/professional-phone";
import {
  buildCancellationWhatsAppMessage,
  buildWhatsAppUrl,
  formatAppointmentDayMonth,
} from "@/lib/whatsapp-messages";
import { parseAvailableDays } from "@/lib/available-days";
import { resolveAppointmentDuration } from "@/lib/appointment-duration";
import {
  asDurationMinutes,
  startConflicts,
  type AppointmentBlock,
} from "@/lib/slot-occupancy";
import { APPOINTMENT_STATUS } from "@/lib/appointment-status";
import { persistPhoneDigits, phoneFieldError } from "@/lib/phone";

export type ScheduleState =
  | {
      success: true;
      error?: undefined;
      appointmentId?: number | string;
      message?: string;
      /** Slot the appointment had before a reschedule, for the WhatsApp text. */
      previousDate?: string;
      previousTime?: string;
      /** Client cancel via the manage link: row stays as canceled. */
      whatsappUrl?: string;
    }
  | { success?: false; error: string; phoneError?: string };

function dayGrid(availableDays: unknown, date: string): string[] {
  const days = parseAvailableDays(availableDays);
  return days[formatAppointmentDayMonth(date)] ?? [];
}

type OccupancyRow = {
  id?: unknown;
  time?: unknown;
  duration_minutes?: unknown;
  service_id?: unknown;
  status?: unknown;
};

function occupiesSlot(row: OccupancyRow): boolean {
  if (row.status == null || row.status === "") {
    return true;
  }

  return row.status === APPOINTMENT_STATUS.scheduled;
}

async function loadDayBlocks(
  admin: ReturnType<typeof createAdminClient>,
  professionalId: string,
  date: string,
  excludeId?: string
): Promise<AppointmentBlock[]> {
  const withDuration = await admin
    .from("appointments")
    .select("id, time, duration_minutes, service_id, status")
    .eq("professional_id", professionalId)
    .eq("date", date);

  const withStatus = withDuration.error
    ? await admin
        .from("appointments")
        .select("id, time, status")
        .eq("professional_id", professionalId)
        .eq("date", date)
    : null;

  const legacy =
    withDuration.error && withStatus?.error
      ? await admin
          .from("appointments")
          .select("id, time")
          .eq("professional_id", professionalId)
          .eq("date", date)
      : null;

  const source: OccupancyRow[] = !withDuration.error
    ? (withDuration.data ?? [])
    : withStatus && !withStatus.error
      ? (withStatus.data ?? [])
      : (legacy?.data ?? []);

  const rows = source.filter(
    (row) =>
      occupiesSlot(row) && (!excludeId || String(row.id) !== String(excludeId))
  );
  const missingServiceIds = [
    ...new Set(
      rows
        .filter(
          (row) =>
            !asDurationMinutes(row.duration_minutes) && Boolean(row.service_id)
        )
        .map((row) => String(row.service_id))
    ),
  ];
  const durationByService = new Map<string, number>();

  if (missingServiceIds.length > 0) {
    const { data: services } = await admin
      .from("services")
      .select("id, duration_minutes")
      .in("id", missingServiceIds);

    for (const service of services ?? []) {
      const duration = asDurationMinutes(service.duration_minutes);

      if (duration) {
        durationByService.set(String(service.id), duration);
      }
    }
  }

  return rows.map((row) => ({
    time: String(row.time),
    durationMinutes:
      asDurationMinutes(row.duration_minutes) ??
      durationByService.get(String(row.service_id)) ??
      null,
  }));
}

export async function doSchedule(
  _prevState: ScheduleState,
  formData: FormData
): Promise<ScheduleState> {
  const date = formData.get("date") as string;
  const time = formData.get("time") as string;
  const reason = formData.get("reason") as string;
  const client_name = formData.get("client_name") as string;
  const iso = String(formData.get("phone_country") ?? "BR");
  const rawPhone = String(formData.get("client_phone") ?? "");
  const phoneError = phoneFieldError(rawPhone, iso, true);
  const client_phone = persistPhoneDigits(rawPhone, iso);
  const professional_id = formData.get("professional_id") as string;

  if (!client_name || !date || !time) {
    return {
      error: "Campos obrigatórios não preenchidos.",
      ...(phoneError ? { phoneError } : {}),
    };
  }

  if (phoneError) {
    return { error: phoneError, phoneError };
  }

  const admin = createAdminClient();

  const { data: professional } = await admin
    .from("professionals")
    .select("user_id, available_days")
    .eq("id", professional_id)
    .maybeSingle();

  const acceptsBookings = await professionalAcceptsBookings(
    professional?.user_id ?? null
  );

  if (!acceptsBookings) {
    return { error: "Esta agenda não está disponível no momento." };
  }

  const { data: services, error: servicesError } = await admin
    .from("services")
    .select("id, name, duration_minutes")
    .eq("professional_id", professional_id);

  let serviceId: string | null = null;
  let durationMinutes: number | null = null;
  let bookingReason = reason;

  if (!servicesError && (services?.length ?? 0) > 0) {
    const serviceIdRaw = String(formData.get("service_id") ?? "").trim();
    const service = services.find((item) => item.id === serviceIdRaw);

    if (!service) {
      return { error: "Escolha um serviço." };
    }

    serviceId = service.id as string;
    durationMinutes = asDurationMinutes(service.duration_minutes);
    bookingReason = service.name as string;
  }

  const grid = dayGrid(professional?.available_days, date);

  if (grid.length === 0) {
    return { error: "Esta data não está disponível." };
  }

  const blocks = await loadDayBlocks(admin, professional_id, date);

  if (startConflicts(time, durationMinutes, grid, blocks)) {
    return { error: "Horário indisponível. Por favor, escolha outro horário." };
  }

  const payload: Record<string, unknown> = {
    professional_id,
    client_name,
    client_phone,
    date,
    time,
    reason: bookingReason,
  };

  if (serviceId) {
    payload.service_id = serviceId;
    payload.duration_minutes = durationMinutes;
  }

  const { data: inserted, error } = await admin
    .from("appointments")
    .insert(payload)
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
    .select("user_id, available_days")
    .eq("id", professional_id)
    .maybeSingle();

  const acceptsBookings = await professionalAcceptsBookings(
    professional?.user_id ?? null
  );

  if (!acceptsBookings) {
    return { error: "Esta agenda não está disponível no momento." };
  }

  const withDuration = await admin
    .from("appointments")
    .select(
      "id, professional_id, date, time, duration_minutes, service_id, status"
    )
    .eq("id", appointmentId)
    .maybeSingle();

  const appointment = withDuration.error
    ? (
        await admin
          .from("appointments")
          .select("id, professional_id, date, time")
          .eq("id", appointmentId)
          .maybeSingle()
      ).data
    : withDuration.data;

  if (!appointment || appointment.professional_id !== professional_id) {
    return { error: "Agendamento não encontrado." };
  }

  if (
    "status" in appointment &&
    appointment.status === APPOINTMENT_STATUS.canceled
  ) {
    return { error: "Este horário já foi cancelado." };
  }

  const durationMinutes = await resolveAppointmentDuration(
    admin,
    "duration_minutes" in appointment ? appointment.duration_minutes : null,
    "service_id" in appointment ? appointment.service_id : null
  );

  const grid = dayGrid(professional?.available_days, date);

  if (grid.length === 0) {
    return { error: "Esta data não está disponível." };
  }

  const blocks = await loadDayBlocks(
    admin,
    professional_id,
    date,
    appointmentId
  );

  if (startConflicts(time, durationMinutes, grid, blocks)) {
    return { error: "Horário indisponível. Por favor, escolha outro horário." };
  }

  const { data: updated, error } = await admin
    .from("appointments")
    .update({ date, time, reminder_sent_at: null })
    .eq("id", appointmentId)
    .eq("status", APPOINTMENT_STATUS.scheduled)
    .select("id");

  if (error) {
    return { error: "Não foi possível reagendar. Tente novamente." };
  }

  if (!updated?.length) {
    return { error: "Este horário já foi cancelado." };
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
    .select("id, professional_id, client_name, date, time, status")
    .eq("id", appointmentId)
    .maybeSingle();

  if (!appointment || appointment.professional_id !== professional_id) {
    return { error: "Agendamento não encontrado." };
  }

  if (appointment.status === APPOINTMENT_STATUS.canceled) {
    return { error: "Este horário já foi cancelado." };
  }

  const { data: canceledRows, error } = await admin
    .from("appointments")
    .update({
      status: APPOINTMENT_STATUS.canceled,
      canceled_at: new Date().toISOString(),
    })
    .eq("id", appointmentId)
    .eq("professional_id", professional_id)
    .eq("status", APPOINTMENT_STATUS.scheduled)
    .select("id");

  if (error) {
    return { error: "Não foi possível cancelar. Tente novamente." };
  }

  if (!canceledRows?.length) {
    return { error: "Este horário já foi cancelado." };
  }

  // Sem revalidatePath aqui: invalida o cache e recarrega ?gestao=<id>.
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
