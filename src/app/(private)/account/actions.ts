"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/utils/supabase/server";
import { authErrorMessage } from "@/lib/auth-messages";
import { persistPhoneDigits, phoneFieldError } from "@/lib/phone";

export type AccountFormState = {
  success: boolean;
  message?: string;
  error?: string;
  phoneError?: string;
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
  const iso = String(formData.get("phone_country") ?? "BR");
  const raw = String(formData.get("phone") ?? "");
  const phoneError = phoneFieldError(raw, iso, true);
  const phone = persistPhoneDigits(raw, iso);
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

  if (phoneError) {
    return {
      success: false,
      error: phoneError,
      phoneError,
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

async function getOwnProfessional(
  supabase: Awaited<ReturnType<typeof createClient>>
) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { user: null, professional: null, error: "Usuário não autenticado" };
  }

  const { data: professional } = await supabase
    .from("professionals")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!professional) {
    return {
      user,
      professional: null,
      error: "Profissional não encontrado.",
    };
  }

  return { user, professional, error: null };
}

export async function savePushSubscription(payload: {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  userAgent?: string;
}): Promise<AccountFormState> {
  const supabase = await createClient();
  const { user, professional, error } = await getOwnProfessional(supabase);

  if (!user || !professional || error) {
    return { success: false, error: error ?? "Não autenticado." };
  }

  if (!payload.endpoint || !payload.keys?.p256dh || !payload.keys?.auth) {
    return { success: false, error: "Inscrição de push inválida." };
  }

  const { error: upsertError } = await supabase
    .from("push_subscriptions")
    .upsert(
      {
        user_id: user.id,
        professional_id: professional.id,
        endpoint: payload.endpoint,
        p256dh: payload.keys.p256dh,
        auth: payload.keys.auth,
        user_agent: payload.userAgent ?? null,
      },
      { onConflict: "endpoint" }
    );

  if (upsertError) {
    return {
      success: false,
      error:
        "Não foi possível salvar o aviso. Confira se o SQL de push já rodou no Supabase.",
    };
  }

  revalidatePath("/", "layout");

  return { success: true, message: "Avisos ativados neste aparelho." };
}

export async function removePushSubscription(
  endpoint: string
): Promise<AccountFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Usuário não autenticado" };
  }

  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .eq("user_id", user.id)
    .eq("endpoint", endpoint);

  if (error) {
    return { success: false, error: "Não foi possível desativar os avisos." };
  }

  revalidatePath("/", "layout");

  return { success: true, message: "Avisos desativados neste aparelho." };
}

export async function sendTestPush(): Promise<AccountFormState> {
  const supabase = await createClient();
  const { user, professional, error } = await getOwnProfessional(supabase);

  if (!user || !professional || error) {
    return { success: false, error: error ?? "Não autenticado." };
  }

  const { data: subscriptions } = await supabase
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth")
    .eq("professional_id", professional.id);

  if (!subscriptions?.length) {
    return {
      success: false,
      error: "Ative os avisos neste aparelho antes de testar.",
    };
  }

  const { sendPushNotification } = await import("@/lib/web-push");

  try {
    await Promise.all(
      subscriptions.map((subscription) =>
        sendPushNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          },
          {
            title: "Aviso de teste",
            body: "Se você viu isso, os avisos de 10 minutos estão ligados neste celular.",
            url: "/appointments",
          }
        )
      )
    );
  } catch {
    return {
      success: false,
      error: "O envio falhou. Tente ativar os avisos de novo neste aparelho.",
    };
  }

  return { success: true, message: "Aviso de teste enviado." };
}
