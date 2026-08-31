import { createAdminClient } from "@/utils/supabase/admin";
import { toWhatsAppPhoneDigits } from "@/lib/whatsapp-messages";

/** WhatsApp number of the schedule owner, falling back to the auth metadata. */
export async function getProfessionalOwnerPhone(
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
