"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  changePassword,
  ChangePasswordState,
} from "@/app/(private)/change-password/actions";
import { useActionState } from "react";
import { AlertCircle, CheckCircle } from "lucide-react";
import {
  authErrorClass,
  authInputClass,
  authLabelClass,
  authPrimaryButtonClass,
  authSuccessClass,
} from "@/components/auth/styles";

const initialState: ChangePasswordState = {
  success: false,
};

export default function ChangePasswordForm() {
  const [state, formAction, isPending] = useActionState<
    ChangePasswordState,
    FormData
  >(changePassword, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <Label htmlFor="currentPassword" className={authLabelClass}>
          Senha atual
        </Label>
        <Input
          id="currentPassword"
          name="currentPassword"
          type="password"
          required
          className={authInputClass}
          placeholder="Digite sua senha atual"
          disabled={isPending}
        />
      </div>

      <div>
        <Label htmlFor="newPassword" className={authLabelClass}>
          Nova senha
        </Label>
        <Input
          id="newPassword"
          name="newPassword"
          type="password"
          required
          className={authInputClass}
          placeholder="Digite sua nova senha"
          minLength={6}
          disabled={isPending}
        />
      </div>

      <div>
        <Label htmlFor="confirmPassword" className={authLabelClass}>
          Confirmar nova senha
        </Label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          className={authInputClass}
          placeholder="Confirme sua nova senha"
          minLength={6}
          disabled={isPending}
        />
      </div>

      {state.error && (
        <div className={authErrorClass}>
          <AlertCircle className="h-4 w-4" />
          <span>{state.error}</span>
        </div>
      )}

      {state.success && state.message && (
        <div className={authSuccessClass}>
          <CheckCircle className="h-4 w-4" />
          <span>{state.message}</span>
        </div>
      )}

      <Button
        type="submit"
        className={authPrimaryButtonClass}
        disabled={isPending}
      >
        {isPending ? "Alterando..." : "Alterar senha"}
      </Button>
    </form>
  );
}
