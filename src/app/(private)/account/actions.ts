"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { authErrorMessage } from "@/lib/auth-messages";

export type AccountFormState = {
  success: boolean;
  message?: string;
  error?: string;
};

export async function changePassword(
  _prevState: AccountFormState,
  formData: FormData
): Promise<AccountFormState> {
  const supabase = await createClient();

  const currentPassword = formData.get("currentPassword") as string;
  const newPassword = formData.get("newPassword") as string;
  const confirmPassword = formData.get("confirmPassword") as string;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      error: "Usuário não autenticado",
    };
  }

  if (newPassword !== confirmPassword) {
    return {
      success: false,
      error: "As senhas não coincidem.",
    };
  }

  if (newPassword.length < 6) {
    return {
      success: false,
      error: "A senha deve ter no mínimo 6 caracteres.",
    };
  }

  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: user.email!,
    password: currentPassword,
  });

  if (signInError) {
    return {
      success: false,
      error: "Senha atual incorreta.",
    };
  }

  const { error: updateError } = await supabase.auth.updateUser({
    password: newPassword,
  });

  if (updateError) {
    return {
      success: false,
      error: authErrorMessage(updateError.message),
    };
  }

  return {
    success: true,
    message: "Senha alterada. Use a nova senha no próximo acesso.",
  };
}

export async function updateAccountProfile(
  _prevState: AccountFormState,
  formData: FormData
): Promise<AccountFormState> {
  const supabase = await createClient();
  const phone = ((formData.get("phone") as string) || "").replace(/\D/g, "");
  const email = ((formData.get("email") as string) || "").trim().toLowerCase();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      error: "Usuário não autenticado",
    };
  }

  if (phone.length < 10 || phone.length > 11) {
    return {
      success: false,
      error: "Informe um celular válido com DDD.",
    };
  }

  if (!email.includes("@") || !email.includes(".")) {
    return {
      success: false,
      error: "Informe um e-mail válido.",
    };
  }

  const emailChanged = email !== (user.email ?? "").toLowerCase();

  const { data, error } = await supabase.auth.updateUser({
    ...(emailChanged ? { email } : {}),
    data: {
      username: user.user_metadata?.username,
      phone,
    },
  });

  if (error) {
    return {
      success: false,
      error: authErrorMessage(error.message),
    };
  }

  const currentEmail = data.user?.email?.toLowerCase();

  if (currentEmail === email) {
    await supabase
      .from("professionals")
      .update({ email, phone })
      .eq("user_id", user.id);
  } else {
    await supabase
      .from("professionals")
      .update({ phone })
      .eq("user_id", user.id);
  }

  revalidatePath("/", "layout");

  if (emailChanged && currentEmail !== email) {
    return {
      success: true,
      message:
        "Telefone salvo. Confirme o novo e-mail na caixa de entrada para o login passar a usá-lo.",
    };
  }

  return {
    success: true,
    message: "Dados atualizados.",
  };
}
