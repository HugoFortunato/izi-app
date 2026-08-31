import ScheduleConfirmation from "@/components/schedule-confirmation";
import { getConfirmationWhatsAppUrl } from "@/lib/appointment-whatsapp";
import { getPublicProfessional } from "@/lib/professionals-public";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    appointmentId?: string;
    date?: string;
    time?: string;
    weekday?: string;
    mode?: string;
    prevDate?: string;
    prevTime?: string;
  }>;
}

export default async function ConfirmationPage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const { appointmentId, date, time, weekday, mode, prevDate, prevTime } =
    await searchParams;
  const data = await getPublicProfessional(id);

  if (!data) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-4">
        <div className="max-w-md text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
            agenda · confirmação
          </p>
          <h1 className="mt-4 text-3xl font-medium tracking-tight text-zinc-100">
            Esta agenda não está disponível.
          </h1>
        </div>
      </div>
    );
  }

  const confirmationMode = mode === "reschedule" ? "reschedule" : "create";
  const whatsappUrl = await getConfirmationWhatsAppUrl({
    professionalId: id,
    appointmentId: appointmentId ?? "",
    mode: confirmationMode,
    previousDate: prevDate,
    previousTime: prevTime,
  });

  return (
    <ScheduleConfirmation
      // Remount on every new booking so the WhatsApp handoff runs again.
      key={`${appointmentId}-${date}-${time}-${confirmationMode}`}
      professionalId={id}
      professionalData={data}
      appointmentId={appointmentId ?? ""}
      date={date ?? ""}
      time={time ?? ""}
      weekday={weekday ?? ""}
      mode={confirmationMode}
      whatsappUrl={whatsappUrl}
    />
  );
}
