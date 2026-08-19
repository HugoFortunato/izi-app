"use client";

import { useActionState, useEffect } from "react";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  changePassword,
  type AccountFormState,
} from "@/app/(private)/account/actions";
import {
  authErrorClass,
  authInputClass,
  authLabelClass,
  authPrimaryButtonClass,
} from "@/components/auth/styles";

const initialState: AccountFormState = {
  success: false,
};

export default function ChangePasswordForm() {
  const [state, formAction, isPending] = useActionState<
    AccountFormState,
    FormData
  >(changePassword, initialState);

  useEffect(() => {
    if (state.success && state.message) {
      toast.success("Senha alterada", { description: state.message });
    }
  }, [state.message, state.success]);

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
