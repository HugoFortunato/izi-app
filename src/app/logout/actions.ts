"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { cookies } from "next/headers";

export async function logout() {
  const supabase = await createClient();
  const cookieStore = await cookies();

  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error("Erro ao fazer logout:", error);
  }

  cookieStore.delete("activity-token");

  const allCookies = cookieStore.getAll();
  allCookies.forEach(({ name }) => {
    if (
      name.startsWith("sb-") ||
      name.includes("supabase") ||
      name === "activity-token"
    ) {
      cookieStore.delete(name);
    }
  });

  // Revalidar e redirecionar
  revalidatePath("/", "layout");
  redirect("/signin");
}
