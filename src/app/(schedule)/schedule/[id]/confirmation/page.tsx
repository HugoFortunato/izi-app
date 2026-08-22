import ScheduleConfirmation from "@/components/schedule-confirmation";
import { getPublicProfessional } from "@/lib/professionals-public";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    appointmentId?: string;
    date?: string;
    time?: string;
    weekday?: string;
  }>;
}

export default async function ConfirmationPage({
  params,
  searchParams,
}: PageProps) {
  const { id } = await params;
  const { appointmentId, date, time, weekday } = await searchParams;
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

  return (
    <ScheduleConfirmation
      professionalId={id}
      professionalData={data}
      appointmentId={appointmentId ?? ""}
      date={date ?? ""}
      time={time ?? ""}
      weekday={weekday ?? ""}
    />
  );
}
