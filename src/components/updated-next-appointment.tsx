"use client";

import { useState } from "react";
import { RefreshCcwIcon } from "lucide-react";
import { Button } from "./ui/button";

import { updatedNextAppointment } from "@/app/(private)/dashboard/actions";
import { cn } from "@/lib/utils";

export default function UpdatedNextAppointment({
  professionalId,
}: {
  professionalId: string;
}) {
  const [isPending, setIsPending] = useState(false);

  return (
    <Button
      variant="ghost"
      className="cursor-pointer"
      type="button"
      disabled={isPending}
      aria-busy={isPending}
      aria-label="Atualizar próximo atendimento"
      onClick={async (event) => {
        event.preventDefault();
        event.stopPropagation();
        setIsPending(true);

        try {
          await updatedNextAppointment(professionalId);
        } finally {
          setIsPending(false);
        }
      }}
    >
      <RefreshCcwIcon className={cn("h-4 w-4", isPending && "animate-spin")} />
    </Button>
  );
}
