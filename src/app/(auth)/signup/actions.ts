"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { SignUpState } from "@/types/initialState";
import { authErrorMessage } from "@/lib/auth-messages";

export async function signup(
  _prevState: SignUpState,
  formData: FormData
): Promise<SignUpState> {
  const supabase = await createClient();

  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const userName = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const phoneDigits = phone.replace(/\D/g, "");

  if (!email || !phoneDigits || !userName || !password) {
    return {
      success: false,
      message: null,
      error: "Preencha todos os campos.",
    };
  }

  if (phoneDigits.length < 10 || phoneDigits.length > 11) {
    return {
      success: false,
      message: null,
      error: "Informe um celular válido com DDD.",
    };
  }

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        username: userName,
        phone: phoneDigits,
      },
    },
  });

  if (error) {
    console.error("[signup] supabase error", error.message);

    return {
      success: false,
      message: error.message,
      error: authErrorMessage(error.message),
    };
  }

  revalidatePath("/", "layout");
  redirect("/signin?signup=ok");
}
