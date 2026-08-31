import SettingsForm, { SupabaseUserResponse } from "@/components/settings-form";
import { parseAvailableDays } from "@/lib/available-days";
import { createClient } from "@/utils/supabase/server";

export default async function SettingsPage() {
  const supabase = await createClient();

  const { data } = await supabase.auth.getUser();

  const { data: professional } = data.user
    ? await supabase
        .from("professionals")
        .select("available_days")
        .eq("user_id", data.user.id)
        .maybeSingle()
    : { data: null };

  return (
    <SettingsForm
      professionalData={data as unknown as SupabaseUserResponse}
      publishedDays={parseAvailableDays(professional?.available_days)}
    />
  );
}
