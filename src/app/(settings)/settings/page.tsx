import { redirect } from "next/navigation";
import SettingsForm, { SupabaseUserResponse } from "@/components/settings-form";
import { parseAvailableDays } from "@/lib/available-days";
import { createClient } from "@/utils/supabase/server";

export default async function SettingsPage() {
  const supabase = await createClient();

  const { data } = await supabase.auth.getUser();

  const { data: professional } = data.user
    ? await supabase
        .from("professionals")
        .select("id, available_days")
        .eq("user_id", data.user.id)
        .maybeSingle()
    : { data: null };

  const publishedDays = parseAvailableDays(professional?.available_days);
  const hasDays = Object.keys(publishedDays).length > 0;

  if (!hasDays) {
    const { count } = professional?.id
      ? await supabase
          .from("services")
          .select("id", { count: "exact", head: true })
          .eq("professional_id", professional.id)
      : { count: 0 };

    if (!count) {
      redirect("/dashboard");
    }
  }

  return (
    <SettingsForm
      professionalData={data as unknown as SupabaseUserResponse}
      publishedDays={publishedDays}
    />
  );
}
