"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "./ui/button";
import { Calendar } from "./ui/calendar";
import AppointmentsWrapper from "./appointments-wrapper";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { deleteAppointmentsByDate } from "@/app/(private)/appointments/actions";
import { toIsoDateString } from "@/lib/calendar-dates";
import { APPOINTMENT_STATUS } from "@/lib/appointment-status";
import { privateCalendarClassNames } from "@/components/private/styles";
import { cn } from "@/lib/utils";
import { authPrimaryButtonClass } from "@/components/auth/styles";

interface Appointment {
  id: string;
  client_name: string;
  client_phone: string;
  date: string;
  time: string;
  professional_id: string;
  status?: string;
}

interface AppointmentsContentProps {
  deleteAllAppointments: () => void;
  appointments: Appointment[];
}

export default function AppointmentsContent({
  deleteAllAppointments,
  appointments,
}: AppointmentsContentProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isRemoveDayDialogOpen, setIsRemoveDayDialogOpen] = useState(false);

  const [selectedDate, setSelectedDate] = useState<string | undefined>(
    undefined
  );
  const [selectedRemoveDate, setSelectedRemoveDate] = useState<
    Date | undefined
  >(undefined);

  const handleDateSelect = (date: Date | undefined) => {
    if (!date) return;

    const formattedDate = toIsoDateString(date);

    setSelectedDate(formattedDate);
  };

  const handleConfirmRemoveDay = async () => {
    if (!selectedRemoveDate) return;

    const result = await deleteAppointmentsByDate(
      selectedRemoveDate.toISOString().split("T")[0]
    );

    setIsRemoveDayDialogOpen(false);

    if (result && "error" in result && result.error) {
      toast.error(result.error);
      return;
    }

    toast.success("Dia removido da agenda");
    router.push("/dashboard");
  };

  const scheduledCount = (appointments ?? []).filter(
    (appointment) => appointment.status !== APPOINTMENT_STATUS.canceled
  ).length;
  const hasAny = (appointments?.length ?? 0) > 0;

  const toolbarActions = (
    <>
      <Dialog
        open={isRemoveDayDialogOpen}
        onOpenChange={setIsRemoveDayDialogOpen}
      >
        <DialogTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="cursor-pointer rounded-full text-zinc-400 hover:bg-white/5 hover:text-zinc-100"
          >
            Remover um dia
          </Button>
        </DialogTrigger>

        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="mt-8 mb-2 text-start text-base font-medium tracking-tight">
              Remover um dia da agenda
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center px-6 pb-6">
            <p className="mb-4 w-full text-sm text-zinc-400">
              Escolha a data cujos agendamentos devem ser apagados.
            </p>
            <div className="flex w-full justify-center">
              <Calendar
                selected={selectedRemoveDate}
                onSelect={setSelectedRemoveDate}
                initialFocus
                className="text-zinc-100"
                classNames={privateCalendarClassNames}
              />
            </div>
            <Button
              onClick={handleConfirmRemoveDay}
              disabled={!selectedRemoveDate}
              className={cn("mt-6", authPrimaryButtonClass)}
              variant="default"
            >
              Confirmar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Button
        onClick={() => startTransition(() => deleteAllAppointments())}
        variant="destructive"
        disabled={isPending}
        size="sm"
        className="cursor-pointer rounded-full"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <>
            <Trash2 className="h-4 w-4" />
            Excluir todos
          </>
        )}
      </Button>
    </>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-amber-200/50">
          ~/agendamentos#
        </p>
        <h1 className="mt-3 text-3xl font-medium tracking-tight text-zinc-100">
          Meus agendamentos
        </h1>
        <p className="mt-2 text-zinc-400">
          {scheduledCount === 0
            ? hasAny
              ? "Nenhum horário marcado. Os cancelados continuam no histórico."
              : "Ainda não há horários marcados."
            : `${scheduledCount} compromisso${scheduledCount === 1 ? "" : "s"} na agenda.`}
        </p>
      </div>

      {hasAny ? (
        <AppointmentsWrapper
          onDateSelect={handleDateSelect}
          currentDate={selectedDate}
          actions={toolbarActions}
        />
      ) : (
        <section className="rounded-2xl border border-amber-200/15 bg-white/[0.03] p-8 sm:p-10 shadow-[0_0_48px_-18px_rgba(251,191,36,0.45)]">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-amber-200/50">
            vazio
          </p>
          <h2 className="mt-3 text-2xl font-medium tracking-tight text-zinc-100">
            Ninguém marcou ainda.
          </h2>
          <p className="mt-2 max-w-md text-zinc-400">
            Compartilhe o link no painel. Os horários escolhidos pelos clientes
            aparecem aqui.
          </p>
        </section>
      )}
    </div>
  );
}
