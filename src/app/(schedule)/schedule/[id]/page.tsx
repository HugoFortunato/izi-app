import ScheduleForm from "@/components/schedule-form";
import { professionalAcceptsBookings } from "@/lib/subscription-access";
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

  const acceptsBookings = await professionalAcceptsBookings(
    data?.user_id ?? null
  );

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

  return <ScheduleForm professionalId={id} professionalData={data} />;
}
