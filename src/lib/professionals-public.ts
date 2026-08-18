import { createClient } from "@supabase/supabase-js";

export async function getPublicProfessional(id: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return null;
  }

  const supabase = createClient(url, anonKey);
  const { data } = await supabase
    .from("professionals")
    .select("id, name")
    .eq("id", id)
    .maybeSingle();

  return data;
}
