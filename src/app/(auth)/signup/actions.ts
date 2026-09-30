"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { SignUpState } from "@/types/initialState";
import { authErrorMessage } from "@/lib/auth-messages";
import { persistPhoneDigits, phoneFieldError } from "@/lib/phone";

export async function signup(
  _prevState: SignUpState,
  formData: FormData
): Promise<SignUpState> {
  const supabase = await createClient();

  const email = String(formData.get("email") ?? "").trim();
  const userName = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const iso = String(formData.get("phone_country") ?? "BR");
  const raw = String(formData.get("phone") ?? "");
  const phoneError = phoneFieldError(raw, iso, true);
  const phone = persistPhoneDigits(raw, iso);

  if (!email || !userName || !password) {
    return {
      success: false,
      message: null,
      error: "Preencha todos os campos.",
      phoneError: phoneError ?? null,
    };
  }

  if (phoneError) {
    return {
      success: false,
      message: null,
      error: phoneError,
      phoneError,
    };
  }

  const { error } = await supabase.auth.signUp({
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
