import { getAppUrl } from "@/lib/app-url";

export function formatAppointmentDayMonth(isoDate: string): string {
  const parts = isoDate.split("-");

  if (parts.length !== 3) {
    return isoDate;
  }

  const [, month, day] = parts;
  return `${day}/${month}`;
}

/** DB may hand back "14:00:00"; the UI always speaks in "14:00". */
export function formatAppointmentTime(time: string): string {
  return /^\d{2}:\d{2}:\d{2}$/.test(time) ? time.slice(0, 5) : time;
}

export function getAppointmentManageUrl(
  professionalId: string,
  appointmentId: number | string
): string {
  return `${getAppUrl()}/schedule/${professionalId}?gestao=${appointmentId}`;
}

export function buildBookingWhatsAppMessage({
  date,
  time,
  reason,
  clientName,
  appointmentId,
  manageUrl,
}: {
  date: string;
  time: string;
  reason?: string | null;
  clientName?: string | null;
  appointmentId: number | string;
  manageUrl: string;
}): string {
  const lines = ["Olá! Acabei de agendar um horário.", ""];

  const trimmedName = clientName?.trim();

  if (trimmedName) {
    lines.push(`Nome: ${trimmedName}`);
  }

  lines.push(
    `Data: ${formatAppointmentDayMonth(date)}`,
    `Horário: ${formatAppointmentTime(time)}`
  );

  const trimmedReason = reason?.trim();

  if (trimmedReason) {
    lines.push(`Motivo: ${trimmedReason}`);
  }

  lines.push(
    `Código: ${appointmentId}`,
    "",
    "Para reagendar ou cancelar:",
    manageUrl
  );

  return lines.join("\n");
}

export function buildRescheduleWhatsAppMessage({
  date,
  time,
  previousDate,
  previousTime,
  clientName,
  appointmentId,
  manageUrl,
}: {
  date: string;
  time: string;
  previousDate?: string | null;
  previousTime?: string | null;
  clientName?: string | null;
  appointmentId: number | string;
  manageUrl: string;
}): string {
  const lines = ["Olá! Acabei de reagendar meu horário.", ""];

  const trimmedName = clientName?.trim();

  if (trimmedName) {
    lines.push(`Nome: ${trimmedName}`);
  }

  if (previousDate && previousTime) {
    lines.push(
      `Antes: ${formatAppointmentDayMonth(previousDate)} às ${formatAppointmentTime(previousTime)}`
    );
  }

  lines.push(
    `Agora: ${formatAppointmentDayMonth(date)} às ${formatAppointmentTime(time)}`,
    `Código: ${appointmentId}`,
    "",
    "Para reagendar ou cancelar:",
    manageUrl
  );

  return lines.join("\n");
}

export function buildCancellationWhatsAppMessage({
  date,
  time,
  clientName,
  appointmentId,
}: {
  date: string;
  time: string;
  clientName?: string | null;
  appointmentId: number | string;
}): string {
  const lines = ["Olá! Precisei cancelar meu horário.", ""];

  const trimmedName = clientName?.trim();

  if (trimmedName) {
    lines.push(`Nome: ${trimmedName}`);
  }

  lines.push(
    `Data: ${formatAppointmentDayMonth(date)}`,
    `Horário: ${formatAppointmentTime(time)}`,
    `Código: ${appointmentId}`
  );

  return lines.join("\n");
}

export function buildWhatsAppUrl(
  phoneDigits: string | null | undefined,
  message: string
): string | null {
  const text = encodeURIComponent(message);
  const phone = toWhatsAppPhoneDigits(phoneDigits);

  if (!phone) {
    return null;
  }

  // api.whatsapp.com is more reliable on mobile than wa.me after redirects.
  return `https://api.whatsapp.com/send?phone=${phone}&text=${text}`;
}

export function buildWhatsAppChatUrl(
  phoneDigits: string | null | undefined
): string | null {
  const phone = toWhatsAppPhoneDigits(phoneDigits);

  if (!phone) {
    return null;
  }

  return `https://api.whatsapp.com/send?phone=${phone}`;
}

export function formatWhatsAppDisplay(
  phoneDigits: string | null | undefined
): string | null {
  const phone = toWhatsAppPhoneDigits(phoneDigits);

  if (!phone) {
    return null;
  }

  const local = phone.startsWith("55") ? phone.slice(2) : phone;

  if (local.length === 11) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`;
  }

  if (local.length === 10) {
    return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
  }

  return local;
}

/** Digits only, with Brazil country code 55 when missing. */
export function toWhatsAppPhoneDigits(
  phone: string | null | undefined
): string | null {
  const digits = (phone ?? "").replace(/\D/g, "");

  if (digits.length < 10) {
    return null;
  }

  if (digits.startsWith("55")) {
    return digits;
  }

  return `55${digits}`;
}
