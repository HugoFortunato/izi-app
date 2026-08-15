import { createClient } from "@/utils/supabase/server";
import ScheduleConfirmation from "@/components/schedule-confirmation";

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
  const supabase = await createClient();
  const { id } = await params;
  const { appointmentId, date, time, weekday } = await searchParams;

  const { data } = await supabase
    .from("professionals")
    .select("*")
    .eq("id", id)
    .single();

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
