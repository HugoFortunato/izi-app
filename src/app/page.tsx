import type { Metadata } from "next";

import { createClient } from "@/utils/supabase/server";
import LandingPage from "@/components/landing/landing-page";

export const metadata: Metadata = {
  title: {
    absolute: "izi — Agendamento online para profissionais",
  },
};

export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  return <LandingPage isAuthenticated={Boolean(data.user)} />;
}
