/* eslint-disable @typescript-eslint/no-explicit-any */
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { authErrorMessage } from "@/lib/auth-messages";

export async function signup(
  _prevState: any,
  formData: FormData
): Promise<any> {
  const supabase = await createClient();

  const email = formData.get("email") as string;
  const phone = formData.get("phone") as string;
  const userName = formData.get("username") as string;
  const password = formData.get("password") as string;

  console.info("[signup] attempt", {
    email,
    username: userName,
    phone,
    passwordLength: password?.length ?? 0,
  });

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        username: userName,
        phone,
      },
    },
  });

  if (error) {
    console.error("[signup] supabase error", {
      message: error.message,
      status: error.status,
      code: error.code,
      name: error.name,
    });

    return {
      success: false,
      message: error.message,
      error: authErrorMessage(error.message),
    };
  }

  console.info("[signup] supabase ok", {
    userId: data.user?.id ?? null,
    identities: data.user?.identities?.length ?? 0,
    emailConfirmedAt: data.user?.email_confirmed_at ?? null,
  });

  revalidatePath("/", "layout");
  redirect("/signin?signup=ok");
}
