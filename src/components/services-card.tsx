"use client";

import { useActionState, useEffect, useRef, useState } from "react";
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
import { APPOINTMENT_DURATION_OPTIONS } from "@/lib/time-slots";
import { privateCardClass } from "@/components/private/styles";
import {
  authInputClass,
  authLabelClass,
  authPrimaryButtonClass,
} from "@/components/auth/styles";
import { cn } from "@/lib/utils";
import { formatPriceInputFromDigits, type PublicService } from "@/lib/services";
import { ServiceMeta } from "@/components/service-meta";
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
  const formRef = useRef<HTMLFormElement>(null);
  const [priceDigits, setPriceDigits] = useState("");

  useEffect(() => {
    if (createState.success && createState.message) {
      toast.success(createState.message);
    } else if (createState.error) {
      toast.error(createState.error);
    }
    if (createState.success) {
      formRef.current?.reset();
      setPriceDigits("");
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
        Nome, tempo estimado e preço. O cliente escolhe o serviço no link; a
        duração reserva os horários seguintes na grade.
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
                <p className="mt-1.5">
                  <ServiceMeta
                    durationMinutes={service.duration_minutes}
                    priceCents={service.price_cents}
                  />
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

      <form
        ref={formRef}
        action={createAction}
        className="mt-6 grid gap-3 sm:grid-cols-2"
      >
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
        <div>
          <Label htmlFor="service-price" className={authLabelClass}>
            Preço
          </Label>
          <input type="hidden" name="price_cents" value={priceDigits} />
          <Input
            id="service-price"
            inputMode="numeric"
            required
            placeholder="R$ 0,00"
            value={formatPriceInputFromDigits(priceDigits)}
            onChange={(event) =>
              setPriceDigits(event.target.value.replace(/\D/g, "").slice(0, 8))
            }
            className={cn(authInputClass, "mt-1")}
            disabled={createPending}
          />
        </div>
        <div className="sm:col-span-2">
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
