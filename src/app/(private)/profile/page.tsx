import { redirect } from "next/navigation";

import { createClient } from "@/utils/supabase/server";
import ProfileForm from "@/components/profile-form";
import {
  privateKickerClass,
  privateMutedClass,
  privateTitleClass,
} from "@/components/private/styles";
import { cn } from "@/lib/utils";
import type { ProfessionalProfile, PublicTestimonial } from "@/lib/profile";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data?.user) {
    redirect("/signin");
  }

  const { data: professional } = await supabase
    .from("professionals")
    .select("id, photo_url, instagram, address")
    .eq("user_id", data.user.id)
    .maybeSingle();

  const profile: ProfessionalProfile = {
    photo_url:
      typeof professional?.photo_url === "string"
        ? professional.photo_url
        : null,
    instagram:
      typeof professional?.instagram === "string"
        ? professional.instagram
        : null,
    address:
      typeof professional?.address === "string" ? professional.address : null,
  };

  let testimonials: PublicTestimonial[] = [];

  if (professional?.id) {
    const { data: rows, error: testimonialsError } = await supabase
      .from("professional_testimonials")
      .select("id, author_name, content")
      .eq("professional_id", professional.id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (!testimonialsError) {
      testimonials = (rows ?? []).filter(
        (row): row is PublicTestimonial =>
          Boolean(row?.id) &&
          typeof row.author_name === "string" &&
          typeof row.content === "string"
      );
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-10">
        <p className={privateKickerClass}>~/perfil#</p>
        <h1 className={cn(privateTitleClass, "mt-3")}>Perfil do comércio</h1>
        <p className={cn(privateMutedClass, "mt-2 max-w-xl")}>
          Foto, endereço, Instagram e depoimentos. O cliente vê isso no link da
          agenda.
        </p>
      </div>

      <ProfileForm profile={profile} testimonials={testimonials} />
    </div>
  );
}
