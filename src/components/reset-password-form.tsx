"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  resetPassword,
  ResetPasswordState,
} from "@/app/(auth)/reset-password/actions";
import {
  authErrorClass,
  authInputClass,
  authLabelClass,
  authPrimaryButtonClass,
} from "@/components/auth/styles";

const initialState: ResetPasswordState = {
  success: false,
};

export default function ResetPasswordForm() {
  const [state, formAction, isPending] = useActionState<
    ResetPasswordState,
    FormData
  >(resetPassword, initialState);

  return (
    <div className="space-y-8">
      <div className="lg:hidden">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
          auth · nova senha
        </p>
      </div>
      <div>
        <h2 className="text-3xl font-medium tracking-tight text-zinc-100">
          Defina sua nova senha
        </h2>
        <p className="mt-2 text-zinc-400">
          Digite uma nova senha segura para sua conta.
        </p>
      </div>

      <form action={formAction} className="space-y-4">
        <div>
          <Label htmlFor="password" className={authLabelClass}>
            Nova senha
          </Label>
          <Input
            id="password"
            name="password"
            type="password"
            required
            className={authInputClass}
            placeholder="Digite sua nova senha"
            minLength={6}
          />
        </div>

        <div>
          <Label htmlFor="confirmPassword" className={authLabelClass}>
            Confirmar senha
          </Label>
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            required
            className={authInputClass}
            placeholder="Confirme sua nova senha"
            minLength={6}
          />
        </div>

        {state.error && (
          <div className={authErrorClass}>
            <span>{state.error}</span>
          </div>
        )}

        <Button
          type="submit"
          className={authPrimaryButtonClass}
          disabled={isPending}
        >
          {isPending ? "Salvando..." : "Redefinir senha"}
        </Button>
      </form>
    </div>
  );
}
