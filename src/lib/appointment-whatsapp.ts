import { createAdminClient } from "@/utils/supabase/admin";
import { getProfessionalOwnerPhone } from "@/lib/professional-phone";
import {
  buildBookingWhatsAppMessage,
  buildRescheduleWhatsAppMessage,
  buildWhatsAppUrl,
  getAppointmentManageUrl,
} from "@/lib/whatsapp-messages";

/**
 * WhatsApp link the client uses to confirm a booking with the professional.
 * Built on the server on every render, so a refresh never loses it.
 */
export async function getConfirmationWhatsAppUrl({
  professionalId,
  appointmentId,
  mode,
  previousDate,
  previousTime,
}: {
  professionalId: string;
  appointmentId: string;
  mode: "create" | "reschedule";
  previousDate?: string;
  previousTime?: string;
}): Promise<string | null> {
  if (!appointmentId) {
    return null;
  }

  const admin = createAdminClient();

  const { data: appointment } = await admin
    .from("appointments")
    .select("id, professional_id, client_name, date, time, reason")
    .eq("id", appointmentId)
    .maybeSingle();

  if (!appointment || appointment.professional_id !== professionalId) {
    return null;
  }

  const { data: professional } = await admin
    .from("professionals")
    .select("user_id")
    .eq("id", professionalId)
    .maybeSingle();

  const phone = await getProfessionalOwnerPhone(
    professionalId,
    professional?.user_id
  );

  if (!phone) {
    console.error(
      "WhatsApp: telefone do profissional não encontrado",
      professionalId,
      professional?.user_id
    );

    return null;
  }

  const manageUrl = getAppointmentManageUrl(professionalId, appointment.id);
  const message =
    mode === "reschedule"
      ? buildRescheduleWhatsAppMessage({
          date: appointment.date,
          time: appointment.time,
          previousDate,
          previousTime,
          clientName: appointment.client_name,
          appointmentId: appointment.id,
          manageUrl,
        })
      : buildBookingWhatsAppMessage({
          date: appointment.date,
          time: appointment.time,
          reason: appointment.reason,
          clientName: appointment.client_name,
          appointmentId: appointment.id,
          manageUrl,
        });

  return buildWhatsAppUrl(phone, message);
}
