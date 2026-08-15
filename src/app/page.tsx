import type { Metadata } from "next";

import { createClient } from "@/utils/supabase/server";
import LandingPage from "@/components/landing/landing-page";

export const metadata: Metadata = {
  title: "izi — Agendamento online para profissionais",
  description:
    "Defina sua disponibilidade, compartilhe um link e deixe o cliente marcar sozinho. Confirmação no WhatsApp, sem vai-e-volta.",
};

export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  return <LandingPage isAuthenticated={Boolean(data.user)} />;
}
