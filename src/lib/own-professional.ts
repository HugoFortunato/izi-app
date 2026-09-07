import type { SupabaseClient, User } from "@supabase/supabase-js";

export async function findOwnProfessionalId(
  supabase: SupabaseClient,
  user: User
): Promise<string | null> {
  const byUserId = await supabase
    .from("professionals")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (byUserId.data?.id) {
    return byUserId.data.id as string;
  }

  if (user.email) {
    const byEmail = await supabase
      .from("professionals")
      .select("id")
      .eq("email", user.email)
      .maybeSingle();

    if (byEmail.data?.id) {
      return byEmail.data.id as string;
    }
  }

  const name = user.user_metadata?.username as string | undefined;

  if (!name) {
    return null;
  }

  const byName = await supabase
    .from("professionals")
    .select("id")
    .eq("name", name)
    .maybeSingle();

  return (byName.data?.id as string | undefined) ?? null;
}
