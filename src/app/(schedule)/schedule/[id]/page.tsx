import ScheduleForm from "@/components/schedule-form";
import { createClient } from "@/utils/supabase/server";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function SchedulePage({ params }: PageProps) {
  const supabase = await createClient();
  const { id } = (await params) as { id: string };

  const { data } = await supabase
    .from("professionals")
    .select("*")
    .eq("id", id)
    .single();

  return <ScheduleForm professionalId={id} professionalData={data} />;
}
