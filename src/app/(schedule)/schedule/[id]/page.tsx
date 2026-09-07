import type { Metadata } from "next";

import ScheduleForm from "@/components/schedule-form";
import ManageAppointment from "@/components/manage-appointment";
import { professionalAcceptsBookings } from "@/lib/subscription-access";
import {
  getPublicProfessional,
  getPublicServices,
  getPublicTestimonials,
} from "@/lib/professionals-public";
import { getProfessionalOwnerPhone } from "@/lib/professional-phone";
import { resolveAppointmentDuration } from "@/lib/appointment-duration";
import { toWhatsAppPhoneDigits } from "@/lib/whatsapp-messages";
import { APPOINTMENT_STATUS } from "@/lib/appointment-status";
import { createAdminClient } from "@/utils/supabase/admin";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ gestao?: string; reagendar?: string }>;
}

function AppointmentUnavailable() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <div className="max-w-md text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
          agenda · gestão
        </p>
        <h1 className="mt-4 text-3xl font-medium tracking-tight text-zinc-100">
          Agendamento não encontrado.
        </h1>
        <p className="mt-3 text-zinc-400">
          Ele pode já ter sido cancelado. Confira o código no WhatsApp ou peça
          um novo link ao profissional.
        </p>
      </div>
    </div>
  );
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const professional = await getPublicProfessional(id);
  const name = professional?.name || "o profissional";

  return {
    title: `Agendar com ${name}`,
    description: `Escolha o dia e o horário com ${name}. Sem criar conta.`,
    openGraph: {
      title: `Agendar com ${name}`,
      description: `Marque um horário com ${name} na izi.`,
      url: `/schedule/${id}`,
    },
  };
}

export default async function SchedulePage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const { gestao, reagendar } = await searchParams;
  const [data, services, testimonials] = await Promise.all([
    getPublicProfessional(id),
    getPublicServices(id),
    getPublicTestimonials(id),
  ]);
  const admin = createAdminClient();

  const { data: owner } = data
    ? await admin
        .from("professionals")
        .select("user_id, phone")
        .eq("id", id)
        .maybeSingle()
    : { data: null };

  const acceptsBookings = await professionalAcceptsBookings(
    owner?.user_id ?? null
  );

  if (!data) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-4">
        <div className="max-w-md text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
            agenda · indisponível
          </p>
          <h1 className="mt-4 text-3xl font-medium tracking-tight text-zinc-100">
            Esta agenda não está disponível.
          </h1>
        </div>
      </div>
    );
  }

  if (!acceptsBookings) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-4">
        <div className="max-w-md text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
            agenda · indisponível
          </p>
          <h1 className="mt-4 text-3xl font-medium tracking-tight text-zinc-100">
            Esta agenda não está disponível.
          </h1>
          <p className="mt-3 text-zinc-400">
            O profissional não tem um plano ativo no momento. Tente novamente
            mais tarde.
          </p>
        </div>
      </div>
    );
  }

  const professionalData = {
    ...data,
    whatsapp_phone:
      toWhatsAppPhoneDigits(data.phone) ??
      toWhatsAppPhoneDigits(owner?.phone) ??
      (await getProfessionalOwnerPhone(id, owner?.user_id ?? null)),
  };

  if (gestao) {
    const { data: appointment } = await admin
      .from("appointments")
      .select("id, duration_minutes, service_id, status")
      .eq("id", gestao)
      .eq("professional_id", id)
      .maybeSingle();

    if (!appointment || appointment.status === APPOINTMENT_STATUS.canceled) {
      return <AppointmentUnavailable />;
    }

    return (
      <ManageAppointment
        professionalId={id}
        professionalData={professionalData}
        appointmentId={gestao}
        services={services}
        testimonials={testimonials}
        rescheduleDurationMinutes={await resolveAppointmentDuration(
          admin,
          appointment.duration_minutes,
          appointment.service_id
        )}
      />
    );
  }

  let rescheduleDurationMinutes: number | null = null;
  let rescheduleId = "";

  if (reagendar) {
    const { data: appointment } = await admin
      .from("appointments")
      .select("duration_minutes, service_id, status")
      .eq("id", reagendar)
      .eq("professional_id", id)
      .maybeSingle();

    if (!appointment || appointment.status === APPOINTMENT_STATUS.canceled) {
      return <AppointmentUnavailable />;
    }

    rescheduleId = reagendar;
    rescheduleDurationMinutes = await resolveAppointmentDuration(
      admin,
      appointment.duration_minutes,
      appointment.service_id
    );
  }

  return (
    <ScheduleForm
      professionalId={id}
      professionalData={professionalData}
      mode={rescheduleId ? "reschedule" : "create"}
      initialAppointmentId={rescheduleId}
      services={services}
      testimonials={testimonials}
      rescheduleDurationMinutes={rescheduleDurationMinutes}
    />
  );
}
