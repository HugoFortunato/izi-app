"use client";

import React, { useActionState, useState } from "react";
import { Loader } from "lucide-react";
import { redirect } from "next/navigation";
import { toast } from "sonner";

import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { AlertDescription } from "./ui/alert";
import { initialState } from "@/types/initialState";
import { signup } from "@/app/(auth)/signup/actions";
import {
  authErrorClass,
  authInputClass,
  authLabelClass,
  authPrimaryButtonClass,
  authSecondaryButtonClass,
  authSuccessClass,
} from "@/components/auth/styles";

function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, "");

  if (digits.length <= 2) {
    return digits.length ? `(${digits}` : "";
  }
  if (digits.length <= 7) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  }
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

export default function SignUpForm() {
  const [phone, setPhone] = useState("");

  const [state, formAction, isPending] = useActionState(signup, initialState);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhone(e.target.value);
    setPhone(formatted);
  };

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
          Cadastre-se para começar a gerenciar seus agendamentos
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
            <Input
              id="phone"
              type="tel"
              name="phone"
              placeholder="(11) 99999-9999"
              className={authInputClass}
              value={phone}
              onChange={handlePhoneChange}
              maxLength={15}
              required
            />
          </div>

          <div>
            <Label htmlFor="password" className={authLabelClass}>
              Senha
            </Label>
            <Input
              id="password"
              type="password"
              name="password"
              placeholder="••••••••"
              className={authInputClass}
              required
            />
          </div>
        </div>

        {state.success === true && (
          <div className={authSuccessClass}>
            {toast.success(
              "Conta criada com sucesso! Verifique seu e-mail para confirmar."
            )}
            Conta criada. Verifique seu e-mail para confirmar.
          </div>
        )}

        {state.error && (
          <div className={authErrorClass}>
            <AlertDescription className="text-red-200">
              Erro ao criar conta. Verifique os dados e tente novamente.
            </AlertDescription>
          </div>
        )}

        <div className="space-y-3 pt-2">
          <Button type="submit" className={authPrimaryButtonClass}>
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
