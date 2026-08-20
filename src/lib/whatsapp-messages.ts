import { getAppUrl } from "@/lib/app-url";

export function formatAppointmentDayMonth(isoDate: string): string {
  const parts = isoDate.split("-");

  if (parts.length !== 3) {
    return isoDate;
  }

  const [, month, day] = parts;
  return `${day}/${month}`;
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
  appointmentId,
  manageUrl,
}: {
  date: string;
  time: string;
  reason?: string | null;
  appointmentId: number | string;
  manageUrl: string;
}): string {
  const lines = [
    "Olá! Acabei de agendar um horário.",
    "",
    `Data: ${formatAppointmentDayMonth(date)}`,
    `Horário: ${time}`,
  ];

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

export function whatsappStorageKey(appointmentId: string | number): string {
  return `izi-wa-${appointmentId}`;
}
