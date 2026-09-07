import { redirect } from "next/navigation";

import { findOwnProfessionalId } from "@/lib/own-professional";
import { createClient } from "@/utils/supabase/server";

import AppointmentsContent from "@/components/appointments-content";
import { deleteAllAppointments } from "./actions";

export default async function Appointments() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data?.user) {
    redirect("/signin");
  }

  const professionalId = await findOwnProfessionalId(supabase, data.user);

  const { data: appointments } = professionalId
    ? await supabase
        .from("appointments")
        .select("*")
        .eq("professional_id", professionalId)
    : { data: [] };

  return (
    <AppointmentsContent
      appointments={appointments as []}
      deleteAllAppointments={deleteAllAppointments}
    />
  );
}
