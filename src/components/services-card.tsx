"use client";

import { useActionState, useEffect } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createService,
  deleteService,
  type ServiceFormState,
} from "@/app/(private)/dashboard/actions";
import {
  APPOINTMENT_DURATION_OPTIONS,
  formatDurationMinutes,
} from "@/lib/time-slots";
import { privateCardClass } from "@/components/private/styles";
import {
  authInputClass,
  authLabelClass,
  authPrimaryButtonClass,
} from "@/components/auth/styles";
import { cn } from "@/lib/utils";
import type { PublicService } from "@/lib/services";
import { PendingWave } from "@/components/pending-wave";

const initial: ServiceFormState = { success: false };

export default function ServicesCard({
  services,
}: {
  services: PublicService[];
}) {
  const [createState, createAction, createPending] = useActionState(
    createService,
    initial
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    deleteService,
    initial
  );

  useEffect(() => {
    if (createState.success && createState.message) {
      toast.success(createState.message);
    } else if (createState.error) {
      toast.error(createState.error);
    }
  }, [createState]);

  useEffect(() => {
    if (deleteState.success && deleteState.message) {
      toast.success(deleteState.message);
    } else if (deleteState.error) {
      toast.error(deleteState.error);
    }
  }, [deleteState]);

  const isBusy = createPending || deletePending;

  return (
    <section className={cn(privateCardClass, "p-6 sm:p-8")} aria-busy={isBusy}>
      <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-amber-200/50">
        serviços
      </p>
      <h2 className="mt-3 text-2xl font-medium tracking-tight text-zinc-100">
        O que você atende.
      </h2>
      <p className="mt-2 max-w-md text-zinc-400">
        Nome e tempo estimado. O cliente escolhe o serviço no link; a duração
        reserva os horários seguintes na grade.
      </p>

      {services.length > 0 ? (
        <ul className="mt-6 space-y-2">
          {services.map((service) => (
            <li
              key={service.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3"
            >
              <div>
                <p className="text-sm text-zinc-100">{service.name}</p>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500">
                  {formatDurationMinutes(service.duration_minutes)}
                </p>
              </div>
              <form action={deleteAction}>
                <input type="hidden" name="service_id" value={service.id} />
                <Button
                  type="submit"
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 rounded-full p-0 text-red-400 hover:bg-red-400/10 hover:text-red-300"
                  disabled={deletePending}
                  aria-label={`Remover ${service.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-sm text-zinc-500">
          Ainda não há serviços. Cadastre o primeiro para o cliente saber o que
          marcar.
        </p>
      )}

      <form action={createAction} className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Label htmlFor="service-name" className={authLabelClass}>
            Serviço
          </Label>
          <Input
            id="service-name"
            name="name"
            required
            placeholder="Corte + progressiva"
            className={cn(authInputClass, "mt-1")}
            disabled={createPending}
          />
        </div>
        <div>
          <Label htmlFor="service-duration" className={authLabelClass}>
            Tempo
          </Label>
          <select
            id="service-duration"
            name="duration_minutes"
            defaultValue={60}
            disabled={createPending}
            className={cn(
              authInputClass,
              "mt-1 w-full appearance-none px-3 text-sm"
            )}
          >
            {APPOINTMENT_DURATION_OPTIONS.map((option) => (
              <option
                key={option.value}
                value={option.value}
                className="bg-zinc-950 text-zinc-100"
              >
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-3">
          <Button
            type="submit"
            className={cn(
              authPrimaryButtonClass,
              "relative overflow-hidden sm:w-auto sm:min-w-[18rem] sm:px-6",
              createPending && "disabled:opacity-100"
            )}
            disabled={createPending}
          >
            {createPending ? <PendingWave /> : null}
            <span className="relative z-10">Adicionar serviço</span>
          </Button>
        </div>
      </form>
    </section>
  );
}
