"use client";

import { useActionState, useEffect } from "react";
import Link from "next/link";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  requestPasswordReset,
  ForgotPasswordState,
} from "@/app/(auth)/forgot-password/actions";
import {
  authErrorClass,
  authInputClass,
  authLabelClass,
  authPrimaryButtonClass,
  authSuccessClass,
} from "@/components/auth/styles";

const initialState: ForgotPasswordState = {
  success: false,
  isLoading: false,
};

export default function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState<
    ForgotPasswordState,
    FormData
  >(requestPasswordReset, initialState);

  useEffect(() => {
    if (state.success && state.message) {
      toast.success("E-mail enviado", { description: state.message });
    }
  }, [state.message, state.success]);

  return (
    <div className="space-y-8">
      <div className="lg:hidden">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
          auth · recuperar
        </p>
      </div>
      <div>
        <h2 className="text-3xl font-medium tracking-tight text-zinc-100">
          Esqueceu sua senha?
        </h2>
        <p className="mt-2 text-zinc-400">
          Digite seu e-mail e enviaremos um link para redefinir sua senha.
        </p>
      </div>

      <form action={formAction} className="space-y-4">
        <div>
          <Label htmlFor="email" className={authLabelClass}>
            E-mail
          </Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className={authInputClass}
            placeholder="seu@email.com"
          />
        </div>

        {state.error && (
          <div className={authErrorClass}>
            <span>{state.error}</span>
          </div>
        )}

        {state.success && state.message && (
          <div className={authSuccessClass}>
            <span>{state.message}</span>
          </div>
        )}

        <Button
          type="submit"
          className={authPrimaryButtonClass}
          disabled={isPending}
        >
          {isPending ? "Enviando..." : "Enviar link de recuperação"}
        </Button>
      </form>

      <div className="text-center">
        <Link
          href="/signin"
          className="font-mono text-xs text-zinc-500 hover:text-zinc-100"
        >
          Voltar para o login
        </Link>
      </div>
    </div>
  );
}
