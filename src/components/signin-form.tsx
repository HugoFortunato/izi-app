"use client";

import React, { useActionState } from "react";
import { Loader } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { PasswordInput } from "./ui/password-input";
import { Button } from "./ui/button";
import { AlertDescription } from "./ui/alert";
import { signin } from "@/app/(auth)/signin/actions";
import { initialState } from "@/types/initialState";
import {
  authErrorClass,
  authInputClass,
  authLabelClass,
  authPrimaryButtonClass,
  authSecondaryButtonClass,
} from "@/components/auth/styles";

export default function SignInForm() {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(signin, initialState);

  return (
    <div className="space-y-8">
      <div className="lg:hidden">
        <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-zinc-500">
          auth · entrar
        </p>
      </div>
      <div>
        <h2 className="text-3xl font-medium tracking-tight text-zinc-100">
          Entrar na conta
        </h2>
        <p className="mt-2 text-zinc-400">
          Acesse para gerenciar seus agendamentos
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

        <div className="text-right">
          <Link
            href="/forgot-password"
            className="font-mono text-xs text-zinc-500 hover:text-zinc-100"
          >
            Esqueceu sua senha?
          </Link>
        </div>

        {state.error && (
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
            Entrar
          </Button>

          <Button
            type="button"
            className={authSecondaryButtonClass}
            variant="ghost"
            onClick={() => router.push("/signup")}
          >
            Criar nova conta
          </Button>
        </div>
      </form>
    </div>
  );
}
