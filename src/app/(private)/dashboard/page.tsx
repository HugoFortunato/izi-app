import Link from "next/link";
import { redirect } from "next/navigation";
import { format, parseISO } from "date-fns";

import { APPOINTMENT_STATUS } from "@/lib/appointment-status";
import { createClient } from "@/utils/supabase/server";
import ScheduleLink from "@/components/schedule-link";
import SettingsCard from "@/components/settings-card";
import EditScheduleDialog from "@/components/edit-schedule-dialog";
import DashboardShortcuts from "@/components/dashboard-shortcuts";
import {
  privateCardClass,
  privateKickerClass,
  privateMutedClass,
  privateTitleClass,
} from "@/components/private/styles";
import { cn } from "@/lib/utils";
import { FlashToast } from "@/components/flash-toast";
import ServicesCard from "@/components/services-card";
import type { PublicService } from "@/lib/services";
import UpdatedNextAppointment from "@/components/updated-next-appointment";

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ success?: string }>;
}) {
  const { success } = await searchParams;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  const { data: professionals } = await supabase
    .from("professionals")
    .select("*");

  const professional = professionals?.find(
    (p) => p?.email === data?.user?.email
  );

  const now = new Date();
  const brazilDateTime = now.toLocaleString("sv-SE", {
    timeZone: "America/Sao_Paulo",
  });
  const [today, timeWithSeconds] = brazilDateTime.split(" ");
  const currentTime = timeWithSeconds.slice(0, 5);

  const { data: appointments } = await supabase
    .from("appointments")
    .select("*")
    .eq("professional_id", professional?.id)
    .eq("status", APPOINTMENT_STATUS.scheduled)
    .or(`date.gt.${today},and(date.eq.${today},time.gte.${currentTime})`)
    .order("date", { ascending: true })
    .order("time", { ascending: true })
    .limit(1);

  const userId = professional?.id;

  if (error || !data?.user) {
    redirect("/signin");
  }

  const userName =
    data.user.user_metadata?.username ||
    data.user.email?.split("@")[0] ||
    "Usuário";

  let hasAvailableDays = false;
  let availableDaysObj: Record<string, string[]> = {};

  if (professional?.available_days) {
    availableDaysObj =
      typeof professional.available_days === "string"
        ? JSON.parse(professional.available_days)
        : professional.available_days;

    hasAvailableDays = Object.keys(availableDaysObj).length > 0;
  }

  const daysCount = Object.keys(availableDaysObj).length;
  const slotsCount = Object.values(availableDaysObj).flat().length;
  const next = appointments?.[0];

  let services: PublicService[] = [];

  if (professional?.id) {
    const withPrice = await supabase
      .from("services")
      .select("id, name, duration_minutes, price_cents")
      .eq("professional_id", professional.id)
      .order("created_at", { ascending: true });

    const serviceRows = withPrice.error
      ? (
          await supabase
            .from("services")
            .select("id, name, duration_minutes")
            .eq("professional_id", professional.id)
            .order("created_at", { ascending: true })
        ).data
      : withPrice.data;

    services = (serviceRows ?? []).flatMap((row) => {
      if (
        !row?.id ||
        typeof row.name !== "string" ||
        typeof row.duration_minutes !== "number"
      ) {
        return [];
      }

      return [
        {
          id: row.id,
          name: row.name,
          duration_minutes: row.duration_minutes,
          price_cents:
            "price_cents" in row && typeof row.price_cents === "number"
              ? row.price_cents
              : null,
        },
      ];
    });
  }

  const canConfigure = services.length > 0 || hasAvailableDays;

  return (
    <div>
      {success === "password_changed" && (
        <FlashToast
          type="success"
          title="Senha alterada"
          description="Use a nova senha no próximo acesso."
          replaceWith="/dashboard"
        />
      )}
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className={privateKickerClass}>~/painel#</p>
            <h1 className={cn(privateTitleClass, "mt-3")}>Olá, {userName}</h1>
            <p className={cn(privateMutedClass, "mt-2")}>
              O essencial da agenda, num só lugar.
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <ServicesCard services={services} />
          {!professional || !hasAvailableDays ? (
            <SettingsCard canConfigure={canConfigure} />
          ) : (
            <>
              <Link
                href="/appointments"
                className={cn(
                  privateCardClass,
                  "block p-6 transition-colors hover:border-amber-200/30 sm:p-8"
                )}
              >
                <div className="flex items-center gap-2 justify-between">
                  <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-amber-200/50">
                    próximo atendimento
                  </p>

                  <UpdatedNextAppointment professionalId={userId || ""} />
                </div>
                {next?.date ? (
                  <>
                    <p className="mt-3 font-mono text-4xl tracking-tight text-zinc-100 sm:text-5xl">
                      {next.time}
                    </p>
                    <p className="mt-2 text-zinc-400">
                      {format(parseISO(next.date), "dd/MM/yyyy")} ·{" "}
                      {next.client_name}
                      {next.reason ? ` · ${next.reason}` : ""}
                    </p>
                    <p className="mt-6 font-mono text-xs text-zinc-500">
                      ver agendamentos →
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-3 text-3xl font-medium tracking-tight text-zinc-100">
                      Nenhum horário à frente
                    </p>
                    <p className="mt-2 text-zinc-400">
                      Quando alguém marcar, o próximo compromisso aparece aqui.
                    </p>
                    <p className="mt-6 font-mono text-xs text-zinc-500">
                      ver agendamentos →
                    </p>
                  </>
                )}
              </Link>

              <ScheduleLink activityToken={userId || ""} />

              <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <DashboardShortcuts
                    daysCount={daysCount}
                    slotsCount={slotsCount}
                  />
                </div>
                <div className="h-full">
                  <EditScheduleDialog
                    availableDays={professional?.available_days}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
