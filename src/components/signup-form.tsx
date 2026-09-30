"use client";

import { useActionState } from "react";
import { Loader } from "lucide-react";
import { redirect } from "next/navigation";

import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { PasswordInput } from "./ui/password-input";
import { Button } from "./ui/button";
import { AlertDescription } from "./ui/alert";
import PhoneInput from "@/components/phone-input";
import { initialState, type SignUpState } from "@/types/initialState";
import { signup } from "@/app/(auth)/signup/actions";
import {
  authErrorClass,
  authInputClass,
  authLabelClass,
  authPrimaryButtonClass,
  authSecondaryButtonClass,
} from "@/components/auth/styles";

export default function SignUpForm() {
  const [state, formAction, isPending] = useActionState<SignUpState, FormData>(
    signup,
    initialState
  );

  return (
    <div className="space-y-8">
      <div className="lg:hidden">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
          auth · criar conta
        </p>
      </div>
      <div>
        <h2 className="text-3xl font-medium tracking-tight text-zinc-100">
          Criar conta
        </h2>
        <p className="mt-2 text-zinc-400">
          Cadastre-se para começar a gerenciar seus agendamentos. Após o
          cadastro, enviamos um e-mail de confirmação.
        </p>
      </div>

      <form action={formAction} className="space-y-4">
        <div className="space-y-4">
          <div>
            <Label htmlFor="email" className={authLabelClass}>
              E-mail
            </Label>
            <Input
              id="email"
              type="email"
              name="email"
              placeholder="seu@email.com"
              className={authInputClass}
              required
            />
          </div>

          <div>
            <Label htmlFor="username" className={authLabelClass}>
              Nome de usuário
            </Label>
            <Input
              id="username"
              type="text"
              name="username"
              placeholder="seu_usuario"
              className={authInputClass}
              required
            />
          </div>

          <div>
            <Label htmlFor="phone" className={authLabelClass}>
              Telefone
            </Label>
            <PhoneInput
              id="phone"
              name="phone"
              required
              error={state.phoneError}
              className={authInputClass}
            />
          </div>

          <div>
            <Label htmlFor="password" className={authLabelClass}>
              Senha
            </Label>
            <PasswordInput
              id="password"
              name="password"
              placeholder="••••••••"
              className={authInputClass}
              required
            />
          </div>
        </div>

        {state.error && state.error !== state.phoneError && (
          <div className={authErrorClass}>
            <AlertDescription className="text-red-200">
              {state.error}
            </AlertDescription>
          </div>
        )}

        <div className="space-y-3 pt-2">
          <Button
            type="submit"
            className={authPrimaryButtonClass}
            disabled={isPending}
          >
            {isPending && <Loader className="mr-2 h-4 w-4 animate-spin" />}
            Criar conta
          </Button>

          <Button
            type="button"
            className={authSecondaryButtonClass}
            variant="outline"
            onClick={() => redirect("/signin")}
          >
            Já tenho uma conta
          </Button>
        </div>
      </form>

      <p className="text-center font-mono text-xs text-zinc-500">
        Ao criar uma conta, você concorda com nossos termos de serviço e
        política de privacidade.
      </p>
    </div>
  );
}
